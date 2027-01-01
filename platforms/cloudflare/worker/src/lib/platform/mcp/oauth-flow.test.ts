import { describe, expect, it } from "@effect/vitest";
import { createHash, randomBytes } from "node:crypto";
import { Effect, Layer, Option, Redacted } from "effect";
import { TestClock } from "effect/testing";
import { memoryDatabase } from "@partyround/server-db/testing";
import { AuthAdapter, AuthAdapterLive } from "../auth/auth-adapter";
import { mailerUnavailable } from "../email/mailer";
import { ConnectedAppsService, OAuthGrantRepository } from "@partyround/server-auth";
import { AuthConfig } from "../../runtime/config";
import { PublicUrls } from "../../runtime/public-urls";
import { McpGate } from "./mcp-gate";
import { type McpPrincipalShape } from "@partyround/server-mcp";
import { McpQuota } from "@partyround/server-mcp";

const AUTH = "http://localhost:5173/api/auth";
const MCP = "http://localhost:5173/api/mcp";
const REDIRECT = "http://127.0.0.1:33418/callback";
const SCOPES = "library:read library:write offline_access";

const config = Layer.succeed(AuthConfig, {
  secret: Option.some(Redacted.make("oauth-flow-test-secret-of-32-characters")),
  baseUrl: Option.some(AUTH),
  trustedOrigins: [],
  diagnosticToken: Option.none(),
  google: Option.none(),
});

const services = McpGate.layer.pipe(
  Layer.provideMerge(ConnectedAppsService.layer),
  Layer.provideMerge(Layer.mergeAll(AuthAdapterLive, OAuthGrantRepository.layer, McpQuota.layer)),
  Layer.provideMerge(PublicUrls.layer),
  Layer.provide(config),
  Layer.provide(Layer.suspend(memoryDatabase)),
  Layer.provide(mailerUnavailable),
);

const sessionCookie = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

const json = (body: unknown, cookie = "") =>
  ({
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:5173", cookie },
    body: JSON.stringify(body),
  }) satisfies RequestInit;

/** Drives better-auth's provider the way an MCP client and its user do. */
const makeFlow = Effect.gen(function* () {
  const auth = yield* AuthAdapter;
  const send = (path: string, init?: RequestInit) =>
    Effect.promise(() => auth.handler(new Request(`${AUTH}${path}`, init)));

  const signUp = Effect.fn("signUp")(function* (email: string) {
    const response = yield* send(
      "/sign-up/email",
      json({ name: "Mia", email, password: "pw-12345678" }),
    );
    return sessionCookie(response);
  });

  const register = Effect.gen(function* () {
    const response = yield* send(
      "/oauth2/register",
      json({
        client_name: "Claude",
        redirect_uris: [REDIRECT],
        token_endpoint_auth_method: "none",
      }),
    );
    const client = (yield* Effect.promise(() => response.json())) as { client_id: string };
    return client.client_id;
  });

  const authorize = Effect.fn("authorize")(function* (clientId: string, cookie: string) {
    const verifier = randomBytes(32).toString("base64url");
    const query = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: REDIRECT,
      scope: SCOPES,
      state: "s",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
      resource: MCP,
    });
    const response = yield* send(`/oauth2/authorize?${query}`, { headers: { cookie } });
    return { verifier, location: new URL(response.headers.get("location") ?? "about:blank") };
  });

  const consent = Effect.fn("consent")(function* (
    accept: boolean,
    consentPage: URL,
    cookie: string,
  ) {
    const oauthQuery = consentPage.search.slice(1);
    const response = yield* send(
      "/oauth2/consent",
      json({ accept, oauth_query: oauthQuery }, cookie),
    );
    const answer = (yield* Effect.promise(() => response.json())) as { url: string };
    return new URL(answer.url);
  });

  const token = Effect.fn("token")(function* (clientId: string, code: string, verifier: string) {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT,
      client_id: clientId,
      code_verifier: verifier,
      resource: MCP,
    });
    const response = yield* send("/oauth2/token", { method: "POST", body });
    return (yield* Effect.promise(() => response.json())) as {
      access_token: string;
      refresh_token: string;
    };
  });

  const refresh = Effect.fn("refresh")(function* (clientId: string, refreshToken: string) {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
    });
    return yield* send("/oauth2/token", { method: "POST", body });
  });

  /** Connects a fresh user and client end to end, returning the issued tokens. */
  const connect = Effect.fn("connect")(function* (email: string) {
    const cookie = yield* signUp(email);
    const clientId = yield* register;
    const { verifier, location } = yield* authorize(clientId, cookie);
    const callback = yield* consent(true, location, cookie);
    const tokens = yield* token(clientId, callback.searchParams.get("code") ?? "", verifier);
    return { clientId, cookie, tokens };
  });

  return { signUp, register, authorize, consent, token, refresh, connect };
});

const callMcp = (accessToken?: string) =>
  Effect.gen(function* () {
    const gate = yield* McpGate;
    let admitted: McpPrincipalShape | undefined;
    const headers = new Headers({ "content-type": "application/json" });
    if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
    const response = yield* gate.serve(
      new Request(MCP, { method: "POST", headers, body: "{}" }),
      async (_request, principal) => {
        admitted = principal;
        return new Response(null, { status: 204 });
      },
    );
    return { response, admitted };
  });

// Each test runs the real better-auth on a fresh SQLite database with every migration; under a
// full parallel run that takes longer than Vitest's default 5 seconds.
const OAUTH_TEST_TIMEOUT_MS = 20_000;

describe("OAuth for MCP clients", { timeout: OAUTH_TEST_TIMEOUT_MS }, () => {
  it.effect("connects a client: register, authorize, consent, token, MCP request", () =>
    Effect.gen(function* () {
      const flow = yield* makeFlow;
      const cookie = yield* flow.signUp("mia@example.com");
      const clientId = yield* flow.register;
      const { verifier, location } = yield* flow.authorize(clientId, cookie);

      expect(location.origin + location.pathname).toBe("http://localhost:5173/oauth/consent");
      expect(location.searchParams.get("sig")).toBeTruthy();

      const callback = yield* flow.consent(true, location, cookie);
      expect(callback.origin + callback.pathname).toBe(REDIRECT);

      const tokens = yield* flow.token(clientId, callback.searchParams.get("code") ?? "", verifier);
      const { response, admitted } = yield* callMcp(tokens.access_token);

      expect(response.status).toBe(204);
      expect(admitted?.clientId).toBe(clientId);
      expect([...(admitted?.scopes ?? [])]).toEqual(SCOPES.split(" "));
    }).pipe(Effect.provide(services)),
  );

  it.effect("challenges a request without a token with the resource metadata", () =>
    Effect.gen(function* () {
      const { response, admitted } = yield* callMcp();

      expect(response.status).toBe(401);
      expect(response.headers.get("www-authenticate")).toContain(
        'resource_metadata="http://localhost:5173/.well-known/oauth-protected-resource/api/mcp"',
      );
      expect(admitted).toBeUndefined();
    }).pipe(Effect.provide(services)),
  );

  it.effect("rejects a forged token", () =>
    Effect.gen(function* () {
      const forged = ["eyJhbGciOiJFZERTQSJ9", btoa('{"sub":"mia","azp":"x"}'), "c2ln"].join(".");
      const { response } = yield* callMcp(forged);

      expect(response.status).toBe(401);
    }).pipe(Effect.provide(services)),
  );

  it.effect("sends a denied consent back to the client with access_denied", () =>
    Effect.gen(function* () {
      const flow = yield* makeFlow;
      const cookie = yield* flow.signUp("sam@example.com");
      const clientId = yield* flow.register;
      const { location } = yield* flow.authorize(clientId, cookie);
      const callback = yield* flow.consent(false, location, cookie);

      expect(callback.searchParams.get("error")).toBe("access_denied");
      expect(callback.searchParams.get("code")).toBeNull();
    }).pipe(Effect.provide(services)),
  );

  it.effect("lists the client under Connected apps, and revoking it locks the client out", () =>
    Effect.gen(function* () {
      const flow = yield* makeFlow;
      const apps = yield* ConnectedAppsService;
      const { clientId, tokens } = yield* flow.connect("ana@example.com");
      const userId = (yield* callMcp(tokens.access_token)).admitted?.userId ?? "";

      const listed = yield* apps.list(userId);
      expect(listed.map((app) => app.name)).toEqual(["Claude"]);

      yield* apps.revoke(userId, clientId);
      const { response } = yield* callMcp(tokens.access_token);
      const refreshed = yield* flow.refresh(clientId, tokens.refresh_token);

      expect(response.status).toBe(401);
      expect(response.headers.get("www-authenticate")).toContain('error="invalid_token"');
      expect(refreshed.status).toBe(400);
      expect(yield* apps.list(userId)).toEqual([]);
    }).pipe(Effect.provide(services)),
  );

  it.effect("does not let one user revoke another user's app", () =>
    Effect.gen(function* () {
      const flow = yield* makeFlow;
      const apps = yield* ConnectedAppsService;
      const { clientId, tokens } = yield* flow.connect("lee@example.com");
      const error = yield* apps.revoke("someone-else", clientId).pipe(Effect.flip);
      const { response } = yield* callMcp(tokens.access_token);

      expect(error._tag).toBe("ConnectedAppNotFoundError");
      expect(response.status).toBe(204);
    }).pipe(Effect.provide(services)),
  );

  it.effect("keeps two devices of one user connected side by side, and revokes only one", () =>
    Effect.gen(function* () {
      const flow = yield* makeFlow;
      const apps = yield* ConnectedAppsService;
      const cookie = yield* flow.signUp("kai@example.com");
      const connectDevice = Effect.fn("connectDevice")(function* () {
        const clientId = yield* flow.register;
        const { verifier, location } = yield* flow.authorize(clientId, cookie);
        const callback = yield* flow.consent(true, location, cookie);
        const code = callback.searchParams.get("code") ?? "";
        const tokens = yield* flow.token(clientId, code, verifier);
        return { clientId, tokens };
      });
      const desktop = yield* connectDevice();
      const phone = yield* connectDevice();
      const userId = (yield* callMcp(phone.tokens.access_token)).admitted?.userId ?? "";

      expect(desktop.clientId).not.toBe(phone.clientId);
      expect((yield* callMcp(desktop.tokens.access_token)).response.status).toBe(204);
      expect((yield* flow.refresh(desktop.clientId, desktop.tokens.refresh_token)).status).toBe(
        200,
      );
      expect((yield* flow.refresh(phone.clientId, phone.tokens.refresh_token)).status).toBe(200);
      const listed = yield* apps.list(userId);
      expect(listed.map((app) => app.clientId)).toEqual([desktop.clientId, phone.clientId]);
      expect(listed.every((app) => app.lastUsedAt !== null)).toBe(true);

      yield* apps.revoke(userId, desktop.clientId);

      expect((yield* callMcp(desktop.tokens.access_token)).response.status).toBe(401);
      expect((yield* callMcp(phone.tokens.access_token)).response.status).toBe(204);
      expect((yield* apps.list(userId)).map((app) => app.clientId)).toEqual([phone.clientId]);
    }).pipe(Effect.provide(services)),
  );

  it.effect("keeps earlier tokens when the same client authorizes again", () =>
    Effect.gen(function* () {
      const flow = yield* makeFlow;
      const apps = yield* ConnectedAppsService;
      const cookie = yield* flow.signUp("rio@example.com");
      const clientId = yield* flow.register;
      const authorizeOnce = Effect.fn("authorizeOnce")(function* () {
        const { verifier, location } = yield* flow.authorize(clientId, cookie);
        // Once consented, better-auth sends the client straight back with a code.
        const returned = location.searchParams.get("code");
        const callback = returned === null ? yield* flow.consent(true, location, cookie) : location;
        return yield* flow.token(clientId, callback.searchParams.get("code") ?? "", verifier);
      });
      const first = yield* authorizeOnce();
      const second = yield* authorizeOnce();
      const { response, admitted } = yield* callMcp(first.access_token);

      expect(response.status).toBe(204);
      expect((yield* callMcp(second.access_token)).response.status).toBe(204);
      expect((yield* flow.refresh(clientId, first.refresh_token)).status).toBe(200);
      expect((yield* flow.refresh(clientId, second.refresh_token)).status).toBe(200);
      expect((yield* apps.list(admitted?.userId ?? "")).length).toBe(1);
    }).pipe(Effect.provide(services)),
  );

  it.effect("marks an app used by its MCP requests, at most once a minute", () =>
    Effect.gen(function* () {
      const flow = yield* makeFlow;
      const apps = yield* ConnectedAppsService;
      const { tokens } = yield* flow.connect("noa@example.com");
      const lastUsed = (userId: string) =>
        apps.list(userId).pipe(Effect.map((listed) => listed[0]?.lastUsedAt));
      yield* TestClock.setTime(1_000_000);

      const userId = (yield* callMcp(tokens.access_token)).admitted?.userId ?? "";
      expect(yield* lastUsed(userId)).toBe(1_000_000);

      yield* TestClock.adjust("30 seconds");
      yield* callMcp(tokens.access_token);
      expect(yield* lastUsed(userId)).toBe(1_000_000);

      yield* TestClock.adjust("1 minute");
      yield* callMcp(tokens.access_token);
      expect(yield* lastUsed(userId)).toBe(1_090_000);
    }).pipe(Effect.provide(services)),
  );
});
