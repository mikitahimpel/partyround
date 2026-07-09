import { Context, Effect, Layer } from "effect";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import * as schema from "@partyround/db/schema/user";
import type { Env } from "../../../env";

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

export class AuthAdapter extends Context.Tag("AuthAdapter")<AuthAdapter, BetterAuthInstance>() {}

const defaultTrustedOrigins = [
  "https://partyround.gimpelllll.workers.dev",
  "https://partyround.app",
];

const localTrustedOrigins = ["http://localhost:5173", "http://localhost:5179"];

const splitOrigins = (value?: string) =>
  (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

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

export const getAuthTrustedOrigins = (
  env?: Pick<Env, "BETTER_AUTH_URL" | "BETTER_AUTH_TRUSTED_ORIGINS">,
) =>
  Array.from(
    new Set(
      [
        ...splitOrigins(env?.BETTER_AUTH_URL),
        ...splitOrigins(env?.BETTER_AUTH_TRUSTED_ORIGINS),
        ...defaultTrustedOrigins,
        ...(splitOrigins(env?.BETTER_AUTH_URL).some(isLocalOrigin) ? localTrustedOrigins : []),
      ].map(normalizeOrigin),
    ),
  );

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

export const makeAuthAdapterLive = (
  env?: Pick<Env, "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL" | "BETTER_AUTH_TRUSTED_ORIGINS">,
) =>
  Layer.effect(
    AuthAdapter,
    Effect.gen(function* () {
      const db: unknown = yield* SqliteDrizzle;
      const auth = betterAuth({
        database: drizzleAdapter(db as Parameters<typeof drizzleAdapter>[0], {
          provider: "sqlite",
          schema,
        }),
        ...(env?.BETTER_AUTH_SECRET ? { secret: env.BETTER_AUTH_SECRET } : {}),
        ...(env?.BETTER_AUTH_URL ? { baseURL: env.BETTER_AUTH_URL } : {}),
        trustedOrigins: getAuthTrustedOrigins(env),
        basePath: "/auth",
        emailAndPassword: { enabled: true },
        onAPIError: {
          onError: (error) => {
            lastAuthApiError = serializeAuthError(error);
            console.error("Better Auth API error:", lastAuthApiError);
          },
        },
        plugins: [bearer()],
      });
      return auth as unknown as BetterAuthInstance;
    }),
  );

export const AuthAdapterLive = makeAuthAdapterLive();
