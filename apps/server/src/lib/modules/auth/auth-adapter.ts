import { Context, Effect, Layer } from "effect";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import * as schema from "@party-games/db/schema/user";
import type { Env } from "../../../worker";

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

export const makeAuthAdapterLive = (env?: Pick<Env, "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL">) =>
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
        basePath: "/auth",
        emailAndPassword: { enabled: true },
        plugins: [bearer()],
      });
      return auth as unknown as BetterAuthInstance;
    }),
  );

export const AuthAdapterLive = makeAuthAdapterLive();
