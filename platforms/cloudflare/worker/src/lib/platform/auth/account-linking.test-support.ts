import { Effect, Layer, Option, Redacted } from "effect";
import { AccountService, Mailer, type OutgoingEmail } from "@partyround/server-auth";
import { Database } from "@partyround/server-db";
import { session } from "@partyround/server-db/schema/user";
import { memoryDatabase } from "@partyround/server-db/testing";
import { AuthConfig } from "../../runtime/config";
import { PublicUrls } from "../../runtime/public-urls";
import { AccountStoreLive } from "./account-store-live";
import { AuthAdapter, AuthAdapterLive } from "./auth-adapter";

export const SITE = "https://partyround.day";
export const AUTH = `${SITE}/api/auth`;
const CLIENT_ID = "test-client.apps.googleusercontent.com";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const STATE_COOKIE = "better-auth.state";
const SESSION_COOKIE = "better-auth.session_token";

/** What Google says about the person signing in. */
export type GoogleProfile = {
  readonly sub: string;
  readonly email: string;
  readonly name: string;
  readonly emailVerified?: boolean;
};

/** Every email the adapter sent, newest last. */
export const makeOutbox = () => {
  const sent: Array<OutgoingEmail> = [];
  const layer = Layer.succeed(Mailer, {
    available: true,
    send: (email: OutgoingEmail) => Effect.sync(() => void sent.push(email)),
  });
  return { sent, layer };
};

/** better-auth, the account store and service over one in-memory database and the outbox. */
export const accountLayer = (mailer: Layer.Layer<Mailer>) =>
  AccountService.layer.pipe(
    Layer.provideMerge(AccountStoreLive),
    Layer.provideMerge(AuthAdapterLive),
    Layer.provideMerge(PublicUrls.layer),
    Layer.provide(
      Layer.succeed(AuthConfig, {
        secret: Option.some(Redacted.make("account-linking-test-secret-of-32-chars")),
        baseUrl: Option.some(AUTH),
        trustedOrigins: [],
        diagnosticToken: Option.none(),
        google: Option.some({ clientId: CLIENT_ID, clientSecret: Redacted.make("test-secret") }),
      }),
    ),
    Layer.provideMerge(Layer.suspend(memoryDatabase)),
    Layer.provide(mailer),
  );

export type AuthCall = {
  readonly method?: string;
  readonly body?: unknown;
  readonly headers?: HeadersInit;
};

export const callAuth = (path: string, call: AuthCall = {}) =>
  AuthAdapter.use((auth) =>
    Effect.promise(() => {
      const headers = new Headers(call.headers);
      headers.set("origin", SITE);
      if (call.body !== undefined) headers.set("content-type", "application/json");
      const url = path.startsWith("http") ? path : `${AUTH}${path}`;
      return auth.handler(
        new Request(url, {
          method: call.method ?? (call.body === undefined ? "GET" : "POST"),
          headers,
          body: call.body === undefined ? undefined : JSON.stringify(call.body),
        }),
      );
    }),
  );

export const jsonOf = (response: Response) =>
  Effect.promise(() => response.json() as Promise<Record<string, unknown>>);

const cookieValue = (response: Response, name: string) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0]!)
    .find((pair) => pair.split("=")[0]!.endsWith(name));

/** The headers of a session that signed up or in with a password. */
export const bearer = (token: string) => new Headers({ authorization: `Bearer ${token}` });

export const signUp = (email: string, password: string, name = "Host") =>
  Effect.gen(function* () {
    const response = yield* callAuth("/sign-up/email", { body: { email, password, name } });
    const body = yield* jsonOf(response);
    return { status: response.status, token: body.token as string | undefined };
  });

export const signIn = (email: string, password: string) =>
  Effect.gen(function* () {
    const response = yield* callAuth("/sign-in/email", { body: { email, password } });
    const body = yield* jsonOf(response);
    return { status: response.status, token: body.token as string | undefined };
  });

/** The one link in an email. */
export const linkIn = (email: OutgoingEmail) => {
  const link = /https?:\/\/\S+/.exec(email.text)?.[0];
  if (!link) throw new Error(`no link in "${email.subject}"`);
  return link;
};

const base64Url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

// better-auth reads Google's id token without checking its signature: it came straight from
// Google's token endpoint over TLS, which this test stands in for.
const idTokenFor = (profile: GoogleProfile, nonce: string | null) => {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://accounts.google.com",
    aud: CLIENT_ID,
    sub: profile.sub,
    email: profile.email,
    email_verified: profile.emailVerified ?? true,
    name: profile.name,
    nonce,
    iat: now,
    exp: now + 3600,
  };
  return `${base64Url({ alg: "none" })}.${base64Url(claims)}.`;
};

/** Answers Google's token endpoint with `profile` while `effect` runs. */
const asGoogle = <A, E, R>(
  profile: GoogleProfile,
  nonce: string | null,
  effect: Effect.Effect<A, E, R>,
) =>
  Effect.acquireUseRelease(
    Effect.sync(() => {
      const realFetch = globalThis.fetch;
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const target = input instanceof Request ? input.url : String(input);
        if (!target.startsWith(GOOGLE_TOKEN_ENDPOINT)) return realFetch(input, init);
        return Response.json({
          access_token: "google-access-token",
          id_token: idTokenFor(profile, nonce),
          token_type: "Bearer",
          expires_in: 3600,
        });
      }) as typeof fetch;
      return realFetch;
    }),
    () => effect,
    (realFetch) => Effect.sync(() => void (globalThis.fetch = realFetch)),
  );

/** Where Google's consent screen would send the browser back, and what it carries. */
const completeAtGoogle = (start: Response, profile: GoogleProfile) =>
  Effect.gen(function* () {
    const { url } = yield* jsonOf(start);
    const consent = new URL(url as string);
    const state = consent.searchParams.get("state");
    const callback = `${AUTH}/callback/google?code=google-code&state=${state}`;
    const cookie = cookieValue(start, STATE_COOKIE) ?? "";
    const response = yield* asGoogle(
      profile,
      consent.searchParams.get("nonce"),
      callAuth(callback, { headers: { cookie } }),
    );
    const location = new URL(response.headers.get("location") ?? "", SITE);
    const sessionCookie = cookieValue(response, SESSION_COOKIE);
    return {
      location,
      error: location.searchParams.getAll("error"),
      session: sessionCookie ? new Headers({ cookie: sessionCookie }) : null,
    };
  });

export const GOOGLE_CALLBACK = `${SITE}/login/google`;
export const GOOGLE_ERROR = `${SITE}/login?error=google`;

/** "Continue with Google" on the login page, through Google, back to the site. */
export const signInWithGoogle = (profile: GoogleProfile) =>
  Effect.gen(function* () {
    const start = yield* callAuth("/sign-in/social", {
      body: { provider: "google", callbackURL: GOOGLE_CALLBACK, errorCallbackURL: GOOGLE_ERROR },
    });
    return yield* completeAtGoogle(start, profile);
  });

export const ACCOUNT_PAGE = `${SITE}/app/account`;

/** "Link Google" on the account screen of the session in `headers`. */
export const linkGoogle = (headers: Headers, profile: GoogleProfile) =>
  Effect.gen(function* () {
    const start = yield* callAuth("/link-social", {
      headers,
      body: { provider: "google", callbackURL: ACCOUNT_PAGE, errorCallbackURL: ACCOUNT_PAGE },
    });
    if (start.status !== 200) return { status: start.status, error: [] as string[] };
    const done = yield* completeAtGoogle(start, profile);
    return { status: start.status, error: done.error };
  });

/** The provider ids of the sign-in methods of the session in `headers`. */
export const providersOf = (headers: Headers) =>
  AccountService.use((account) => account.signIn(headers)).pipe(
    Effect.map((signIn) => signIn.methods.map((method) => method.provider).sort()),
  );

/** Moves every session's sign-in back by `seconds`, as if the user signed in that long ago. */
export const ageSessions = (seconds: number) =>
  Database.use((database) =>
    database.use((db) =>
      db
        .update(session)
        .set({ createdAt: new Date(Date.now() - seconds * 1000) })
        .then(() => undefined),
    ),
  ).pipe(Effect.orDie);

export const sessionUserId = (headers: Headers) =>
  AuthAdapter.use((auth) =>
    Effect.promise(() => auth.api.getSession({ headers })).pipe(
      Effect.map((session) => session?.user.id ?? null),
    ),
  );
