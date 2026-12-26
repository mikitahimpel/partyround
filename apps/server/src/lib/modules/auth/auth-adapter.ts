import { Context, Effect, Layer, Option } from "effect";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { Database } from "@partyround/db";
import * as schema from "@partyround/db/schema/user";
import { AuthConfig, authSecret } from "../../runtime/config";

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
};

export class AuthAdapter extends Context.Service<AuthAdapter, BetterAuthInstance>()(
  "AuthAdapter",
) {}

const defaultTrustedOrigins = [
  "https://partyround.gimpelllll.workers.dev",
  "https://partyround.app",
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
  Effect.runFork(Effect.logError("Better Auth API error").pipe(Effect.annotateLogs(summary)));
};

const makeAuthAdapter = Effect.gen(function* () {
  const { client } = yield* Database;
  const config = yield* AuthConfig;
  const secret = authSecret(config);
  const baseUrl = Option.getOrUndefined(config.baseUrl);
  const auth = betterAuth({
    database: drizzleAdapter(client, { provider: "sqlite", schema }),
    ...(secret ? { secret } : {}),
    ...(baseUrl ? { baseURL: baseUrl } : {}),
    trustedOrigins: getAuthTrustedOrigins({ baseUrl, trustedOrigins: config.trustedOrigins }),
    basePath: "/auth",
    emailAndPassword: { enabled: true },
    onAPIError: { onError: recordAuthApiError },
    plugins: [bearer()],
  });
  return auth as unknown as BetterAuthInstance;
});

export const AuthAdapterLive = Layer.effect(AuthAdapter, makeAuthAdapter);
