import { Context, Effect, Layer } from "effect"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { bearer } from "better-auth/plugins"
import type { SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import * as schema from "@party-games/db/schema/user"

export interface AuthClient {
  readonly handler: (request: Request) => Promise<Response>
  readonly getSession: (token: string) => Effect.Effect<
    { user: { id: string; name: string; email: string | null; isGuest: boolean } } | null,
    AuthError
  >
  readonly createGuestSession: (displayName: string) => Effect.Effect<
    { userId: string; sessionToken: string },
    AuthError
  >
}

export class AuthError {
  readonly _tag = "AuthError"
  constructor(readonly message: string) {}
}

export class AuthService extends Context.Tag("AuthService")<
  AuthService,
  AuthClient
>() {}

const buildBetterAuth = (db: SqliteRemoteDatabase<any>) =>
  betterAuth({
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
    },
    plugins: [bearer()],
  })

export const AuthServiceLive = Layer.effect(
  AuthService,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle

    const auth = buildBetterAuth(db as any)

    return {
      handler: (request: Request) => auth.handler(request),

      getSession: (token: string) =>
        Effect.tryPromise({
          try: async () => {
            const headers = new Headers()
            headers.set("Authorization", `Bearer ${token}`)
            const session = await auth.api.getSession({ headers })
            if (!session) return null
            return {
              user: {
                id: session.user.id,
                name: session.user.name,
                email: session.user.email,
                isGuest: false,
              },
            }
          },
          catch: (e) => new AuthError(String(e)),
        }),

      createGuestSession: (displayName: string) =>
        Effect.tryPromise({
          try: async () => {
            // TODO: Implement guest session creation
            // For now, create a temporary user + session
            throw new Error("Guest sessions not yet implemented")
          },
          catch: (e) => new AuthError(String(e)),
        }),
    }
  }),
)
