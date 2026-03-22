import { Context, Effect, Layer } from "effect"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import { inArray } from "drizzle-orm"
import { user } from "@party-games/db/schema/user"

export interface UserInfo {
  readonly id: string
  readonly name: string
  readonly email: string | null
  readonly isGuest: boolean
}

export class UserService extends Context.Tag("UserService")<
  UserService,
  {
    readonly getByIds: (ids: ReadonlyArray<string>) => Effect.Effect<ReadonlyArray<UserInfo>, DatabaseError>
  }
>() {}

export class DatabaseError {
  readonly _tag = "DatabaseError"
  constructor(readonly message: string) {}
}

export const UserServiceLive = Layer.effect(
  UserService,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle

    return {
      getByIds: (ids) =>
        Effect.tryPromise({
          try: async () => {
            if (ids.length === 0) return []
            const rows = await db
              .select({
                id: user.id,
                name: user.name,
                email: user.email,
                isGuest: user.isGuest,
              })
              .from(user)
              .where(inArray(user.id, [...ids]))

            return rows.map((r) => ({
              id: r.id,
              name: r.name,
              email: r.email ?? null,
              isGuest: Boolean(r.isGuest),
            }))
          },
          catch: (e) => new DatabaseError(String(e)),
        }),
    }
  }),
)
