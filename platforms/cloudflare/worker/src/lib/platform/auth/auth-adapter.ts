import { Context, Effect, Layer, Option, Scheduler } from "effect";
import { syncScheduler } from "../../runtime/sync-scheduler";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { bearer, jwt } from "better-auth/plugins";
import { mcp, requireMcpAuth } from "@better-auth/mcp";
import {
  accountEmail,
  emailLocaleOf,
  isRecentSignIn,
  Mailer,
  RECENT_SIGN_IN_SECONDS,
  type EmailKind,
  type EmailLocale,
} from "@partyround/server-auth";
import { Database } from "@partyround/server-db";
import * as oauthSchema from "@partyround/server-db/schema/oauth";
import * as userSchema from "@partyround/server-db/schema/user";
import { LIBRARY_READ_SCOPE, MCP_SCOPES } from "@partyround/protocol-auth";
import { AuthConfig, authSecret, socialProviders } from "../../runtime/config";
import { PublicUrls, type PublicUrlsShape } from "../../runtime/public-urls";
import { makeLazyInstance } from "./lazy-auth";

type AccessTokenClaims = Parameters<Parameters<typeof requireMcpAuth>[1]>[1];

export type McpRequestHandler = (request: Request, claims: AccessTokenClaims) => Promise<Response>;

type WithHeaders = { headers: Headers };

export type BetterAuthInstance = {
  readonly handler: (request: Request) => Promise<Response>;
  readonly api: {
    readonly getSession: (args: WithHeaders) => Promise<{
      user: { id: string; name: string; email: string; emailVerified: boolean };
      session: { createdAt: Date };
    } | null>;
    readonly signUpEmail: (args: {
      body: { name: string; email: string; password: string };
    }) => Promise<{ user: { id: string }; token: string } | null>;
    readonly listUserAccounts: (
      args: WithHeaders,
    ) => Promise<ReadonlyArray<{ id: string; providerId: string }>>;
    readonly setPassword: (
      args: WithHeaders & { body: { newPassword: string } },
    ) => Promise<unknown>;
    readonly unlinkAccount: (
      args: WithHeaders & { body: { accountId: string } },
    ) => Promise<unknown>;
    readonly sendVerificationEmail: (
      args: WithHeaders & { body: { email: string } },
    ) => Promise<unknown>;
  };
  /** Whether a deployment can send mail; without it confirmation and reset are off. */
  readonly emailAvailable: boolean;
  /** Whether Google sign-in is configured. */
  readonly googleAvailable: boolean;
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

// Linking Google needs a recent sign-in, like unlinking and setting a password: a device left
// signed in must not let someone attach their own Google account to it.
const SENSITIVE_PATHS = new Set(["/link-social"]);

type ReadSession = (headers: Headers) => Promise<{ session: { createdAt: Date } } | null>;

// The session is read through the API rather than from the hook's context: user hooks run before
// the bearer plugin's, so a bearer-token request has no session in the context yet. With none,
// the endpoint's own session check answers 401.
const requireRecentSignIn = (readSession: ReadSession) =>
  createAuthMiddleware(async (ctx) => {
    if (!SENSITIVE_PATHS.has(ctx.path) || !ctx.headers) return;
    const found = await readSession(ctx.headers);
    if (!found) return;
    if (!isRecentSignIn(new Date(found.session.createdAt), Date.now())) {
      throw new APIError("FORBIDDEN", {
        code: "SESSION_NOT_FRESH",
        message: "Sign in again to link an account",
      });
    }
  });

// The confirmation link lands on the web app's page in the language the user asked from.
const verifiedPage = (urls: PublicUrlsShape, locale: EmailLocale) =>
  `${urls.web}${locale === "ru" ? "/ru" : ""}${VERIFIED_PATH}`;

const VERIFIED_PATH = "/login/verified";

const withCallback = (url: string, callbackURL: string) => {
  const target = new URL(url);
  target.searchParams.set("callbackURL", callbackURL);
  return target.toString();
};

const makeAuthAdapter = Effect.gen(function* () {
  const { client } = yield* Database;
  const config = yield* AuthConfig;
  const urls = yield* PublicUrls;
  const mailer = yield* Mailer;
  const secret = authSecret(config);
  const baseUrl = Option.getOrUndefined(config.baseUrl);
  const providers = socialProviders(config);

  // A failed send is logged and swallowed: better-auth answers a reset request the same way
  // whether or not the address exists, and a sign-up must not fail because mail is down.
  const sendAccountEmail = (
    kind: EmailKind,
    user: { email: string },
    url: string,
    request: Request | undefined,
  ) => {
    const locale = emailLocaleOf(request?.headers ?? new Headers());
    const link = kind === "verify-email" ? withCallback(url, verifiedPage(urls, locale)) : url;
    const email = accountEmail({ kind, locale, to: user.email, url: link });
    return Effect.runPromise(
      mailer.send(email).pipe(
        Effect.catch((error) =>
          Effect.logError("Account email was not sent").pipe(
            Effect.annotateLogs({ kind, error: error.message }),
          ),
        ),
        Effect.provideService(Scheduler.Scheduler, syncScheduler),
      ),
    );
  };

  const createAuth = () =>
    betterAuth({
      database: drizzleAdapter(client, { provider: "sqlite", schema }),
      ...(secret ? { secret } : {}),
      // The public URL rather than the Worker's own `/auth` mount: OAuth clients follow the URLs
      // better-auth builds from it, and the Worker edge maps `/auth/*` onto its path.
      baseURL: urls.auth,
      trustedOrigins: getAuthTrustedOrigins({ baseUrl, trustedOrigins: config.trustedOrigins }),
      basePath: "/auth",
      emailAndPassword: {
        enabled: true,
        ...(mailer.available
          ? {
              sendResetPassword: ({ user, url }, request) =>
                sendAccountEmail("reset-password", user, url, request),
            }
          : {}),
        // Whoever held the old password, maybe someone who registered this address before its
        // owner did, is signed out everywhere.
        revokeSessionsOnPasswordReset: true,
        // The reset link reached this inbox, which proves the address, so Google sign-in with
        // it now opens this account.
        onPasswordReset: ({ user }) => markEmailVerified(user.id),
      },
      emailVerification: {
        sendOnSignUp: mailer.available,
        sendVerificationEmail: ({ user, url }, request) =>
          sendAccountEmail("verify-email", user, url, request),
      },
      session: { freshAge: RECENT_SIGN_IN_SECONDS },
      socialProviders: providers,
      // better-auth attaches Google to an existing account with the same address only once that
      // address is verified (`requireLocalEmailVerified`, on by default): someone could have
      // registered another person's address with a password to take the account over. Such a
      // sign-in comes back with `account_not_linked`, which the login page explains. Linking from
      // the account screen also requires Google's address to match the account's.
      account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
      hooks: {
        before: requireRecentSignIn(async (headers) => (await api()).getSession({ headers })),
      },
      onAPIError: { onError: recordAuthApiError },
      plugins: [bearer(), jwt(), mcpProvider(urls)],
    });
  const acquire = makeLazyInstance(createAuth);
  // The hooks above call the instance they configure; the explicit types end the inference loop.
  async function api(): Promise<BetterAuthInstance["api"]> {
    return (await acquire()).api as unknown as BetterAuthInstance["api"];
  }
  async function markEmailVerified(userId: string): Promise<void> {
    const context = await (await acquire()).$context;
    await context.internalAdapter.updateUser(userId, { emailVerified: true });
  }
  return {
    handler: async (request) => (await acquire()).handler(request),
    api: {
      getSession: async (args) => (await api()).getSession(args),
      signUpEmail: async (args) => (await api()).signUpEmail(args),
      listUserAccounts: async (args) => (await api()).listUserAccounts(args),
      setPassword: async (args) => (await api()).setPassword(args),
      unlinkAccount: async (args) => (await api()).unlinkAccount(args),
      sendVerificationEmail: async (args) => (await api()).sendVerificationEmail(args),
    },
    emailAvailable: mailer.available,
    googleAvailable: "google" in providers,
    guardMcpRequest: (handler) => async (request) =>
      requireMcpAuth(await acquire(), handler, {
        resource: urls.mcpResource,
        requiredScopes: REQUIRED_SCOPES,
        challengeScopes: CHALLENGE_SCOPES,
      })(request),
  } satisfies BetterAuthInstance;
});

export const AuthAdapterLive = Layer.effect(AuthAdapter, makeAuthAdapter);
