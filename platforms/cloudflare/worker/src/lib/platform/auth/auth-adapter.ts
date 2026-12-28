import { Context, Effect, Layer, Option, Scheduler } from "effect";
import { syncScheduler } from "../../runtime/sync-scheduler";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer, jwt } from "better-auth/plugins";
import { mcp, requireMcpAuth } from "@better-auth/mcp";
import { Database } from "@partyround/server-db";
import * as oauthSchema from "@partyround/server-db/schema/oauth";
import * as userSchema from "@partyround/server-db/schema/user";
import { LIBRARY_READ_SCOPE, MCP_SCOPES } from "@partyround/protocol-auth";
import { AuthConfig, authSecret, socialProviders } from "../../runtime/config";
import { PublicUrls, type PublicUrlsShape } from "../../runtime/public-urls";
import { makeLazyInstance } from "./lazy-auth";

type AccessTokenClaims = Parameters<Parameters<typeof requireMcpAuth>[1]>[1];

export type McpRequestHandler = (request: Request, claims: AccessTokenClaims) => Promise<Response>;

export type BetterAuthInstance = {
  readonly handler: (request: Request) => Promise<Response>;
  readonly api: {
    readonly getSession: (args: {
      headers: Headers;
    }) => Promise<{ user: { id: string; name: string; email: string } } | null>;
    readonly signUpEmail: (args: {
      body: { name: string; email: string; password: string };
    }) => Promise<{ user: { id: string }; token: string } | null>;
  };
  /**
   * Verifies an MCP request's OAuth access token (signature, issuer, audience, expiry and the
   * read scope) and calls `handler` with its claims, or answers with the RFC 9728 challenge
   * that starts an MCP client's authorization flow.
   */
  readonly guardMcpRequest: (handler: McpRequestHandler) => (request: Request) => Promise<Response>;
};

export class AuthAdapter extends Context.Service<AuthAdapter, BetterAuthInstance>()(
  "AuthAdapter",
) {}

// Production's own domain, and its workers.dev URL, which keeps serving the same site.
const defaultTrustedOrigins = [
  "https://partyround.day",
  "https://partyround.gimpelllll.workers.dev",
];

const localTrustedOrigins = ["http://localhost:5173", "http://localhost:5179"];

type OriginSettings = {
  readonly baseUrl?: string;
  readonly trustedOrigins?: ReadonlyArray<string>;
};

const normalizeOrigin = (value: string) => {
  try {
    const url = new URL(value);
    return `${url.protocol}//${url.host}`;
  } catch {
    return value.replace(/\/+$/, "");
  }
};

const isLocalOrigin = (value?: string) => {
  if (!value) return false;
  try {
    const hostname = new URL(value).hostname;
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
};

export const getAuthTrustedOrigins = (settings: OriginSettings = {}) => {
  const baseOrigins = settings.baseUrl ? [settings.baseUrl] : [];
  const localOrigins = isLocalOrigin(settings.baseUrl) ? localTrustedOrigins : [];
  const origins = [
    ...baseOrigins,
    ...(settings.trustedOrigins ?? []),
    ...defaultTrustedOrigins,
    ...localOrigins,
  ];
  return Array.from(new Set(origins.map(normalizeOrigin)));
};

type AuthApiDiagnosticError = {
  readonly name?: string;
  readonly message: string;
  readonly status?: string;
  readonly stack?: string;
};

let lastAuthApiError: AuthApiDiagnosticError | null = null;

const serializeAuthError = (error: unknown): AuthApiDiagnosticError => {
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    return {
      name: typeof record.name === "string" ? record.name : undefined,
      message: typeof record.message === "string" ? record.message : String(error),
      status: typeof record.status === "string" ? record.status : undefined,
      stack: typeof record.stack === "string" ? record.stack : undefined,
    };
  }
  return { message: String(error) };
};

export const getLastAuthApiError = () => lastAuthApiError;

const recordAuthApiError = (error: unknown) => {
  lastAuthApiError = serializeAuthError(error);
  const { stack: _stack, ...summary } = lastAuthApiError;
  Effect.runFork(
    Effect.logError("Better Auth API error").pipe(
      Effect.annotateLogs(summary),
      Effect.provideService(Scheduler.Scheduler, syncScheduler),
    ),
  );
};

const schema = { ...userSchema, ...oauthSchema };

// MCP clients ask for the scopes they see in the challenge; offline access gives them a refresh
// token, so a connector keeps working after the hour an access token lives.
const CHALLENGE_SCOPES = MCP_SCOPES;
const REQUIRED_SCOPES = [LIBRARY_READ_SCOPE];

const mcpProvider = (urls: PublicUrlsShape) =>
  mcp({
    resource: urls.mcpResource,
    loginPage: urls.loginPage,
    consentPage: urls.consentPage,
    scopes: [...MCP_SCOPES],
    clientRegistrationDefaultScopes: [...MCP_SCOPES],
    // Claude, Claude Desktop and Claude Code register themselves as public clients (PKCE, no
    // secret) through dynamic client registration.
    allowDynamicClientRegistration: true,
    allowUnauthenticatedClientRegistration: true,
    // Desktop clients that omit `application_type` (Claude Code, Cursor) call back on a loopback
    // URL; registering them as native keeps the https rule for web clients.
    clientRegistrationDefaultApplicationType: "infer",
  });

const makeAuthAdapter = Effect.gen(function* () {
  const { client } = yield* Database;
  const config = yield* AuthConfig;
  const urls = yield* PublicUrls;
  const secret = authSecret(config);
  const baseUrl = Option.getOrUndefined(config.baseUrl);
  const createAuth = () =>
    betterAuth({
      database: drizzleAdapter(client, { provider: "sqlite", schema }),
      ...(secret ? { secret } : {}),
      // The public URL rather than the Worker's own `/auth` mount: OAuth clients follow the URLs
      // better-auth builds from it, and the Worker edge maps `/auth/*` onto its path.
      baseURL: urls.auth,
      trustedOrigins: getAuthTrustedOrigins({ baseUrl, trustedOrigins: config.trustedOrigins }),
      basePath: "/auth",
      emailAndPassword: { enabled: true },
      socialProviders: socialProviders(config),
      // Linking stays on for a signed-in user, but better-auth will not attach Google to an
      // existing account whose address was never verified (`requireLocalEmailVerified`): someone
      // could have registered another person's address with a password to take their account
      // over. Such a sign-in comes back with `account_not_linked`, which the login page explains.
      account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
      onAPIError: { onError: recordAuthApiError },
      plugins: [bearer(), jwt(), mcpProvider(urls)],
    });
  const acquire = makeLazyInstance(createAuth);
  const api = async () => (await acquire()).api as unknown as BetterAuthInstance["api"];
  return {
    handler: async (request) => (await acquire()).handler(request),
    api: {
      getSession: async (args) => (await api()).getSession(args),
      signUpEmail: async (args) => (await api()).signUpEmail(args),
    },
    guardMcpRequest: (handler) => async (request) =>
      requireMcpAuth(await acquire(), handler, {
        resource: urls.mcpResource,
        requiredScopes: REQUIRED_SCOPES,
        challengeScopes: CHALLENGE_SCOPES,
      })(request),
  } satisfies BetterAuthInstance;
});

export const AuthAdapterLive = Layer.effect(AuthAdapter, makeAuthAdapter);
