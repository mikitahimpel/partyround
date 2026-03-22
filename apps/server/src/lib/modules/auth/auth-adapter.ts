import { Context, Effect, Layer } from "effect";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import * as schema from "@party-games/db/schema/user";

interface BetterAuthInstance {
  readonly handler: (request: Request) => Promise<Response>;
  readonly api: {
    readonly getSession: (args: {
      headers: Headers;
    }) => Promise<{ user: { id: string; name: string; email: string } } | null>;
    readonly signUpEmail: (args: {
      body: { name: string; email: string; password: string };
    }) => Promise<{ user: { id: string }; token: string } | null>;
  };
}

export class AuthAdapter extends Context.Tag("AuthAdapter")<AuthAdapter, BetterAuthInstance>() {}

export const AuthAdapterLive = Layer.effect(
  AuthAdapter,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle;
    return betterAuth({
      database: drizzleAdapter(db as any, {
        provider: "sqlite",
        schema,
      }),
      emailAndPassword: { enabled: true },
      plugins: [bearer()],
    }) as unknown as BetterAuthInstance;
  }),
);
