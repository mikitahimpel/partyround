import { Context, Effect, Layer } from "effect"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import { eq } from "drizzle-orm"
import { player } from "@party-games/db/schema/player"
import type { Player, PlayerStatus } from "@party-games/schema"

export class PlayerNotFoundError {
  readonly _tag = "PlayerNotFoundError"
  constructor(readonly userId: string) {}
}

export class DbError {
  readonly _tag = "DbError"
  constructor(readonly message: string) {}
}

export class PlayerService extends Context.Tag("PlayerService")<
  PlayerService,
  {
    readonly create: (args: { userId: string; isAdmin: boolean }) => Effect.Effect<Player, DbError>
    readonly getAll: () => Effect.Effect<ReadonlyArray<Player>, DbError>
    readonly getByUserId: (userId: string) => Effect.Effect<Player | undefined, DbError>
    readonly updateStatus: (args: { userId: string; status: PlayerStatus }) => Effect.Effect<Player, DbError>
    readonly remove: (userId: string) => Effect.Effect<void, DbError>
  }
>() {}

export const PlayerServiceLive = Layer.effect(
  PlayerService,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle

    const mapRow = (row: typeof player.$inferSelect): Player => ({
      userId: row.userId,
      isAdmin: Boolean(row.isAdmin),
      status: row.status as PlayerStatus,
    })

    return {
      create: ({ userId, isAdmin }) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db
              .insert(player)
              .values({ userId, isAdmin, status: "not-ready" })
              .returning()
            return mapRow(row)
          },
          catch: (e) => new DbError(String(e)),
        }),

      getAll: () =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(player)
            return rows.map(mapRow)
          },
          catch: (e) => new DbError(String(e)),
        }),

      getByUserId: (userId) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(player).where(eq(player.userId, userId))
            return rows.length > 0 ? mapRow(rows[0]) : undefined
          },
          catch: (e) => new DbError(String(e)),
        }),

      updateStatus: ({ userId, status }) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db
              .update(player)
              .set({ status })
              .where(eq(player.userId, userId))
              .returning()
            return mapRow(row)
          },
          catch: (e) => new DbError(String(e)),
        }),

      remove: (userId) =>
        Effect.tryPromise({
          try: async () => {
            await db.delete(player).where(eq(player.userId, userId))
          },
          catch: (e) => new DbError(String(e)),
        }),
    }
  }),
)
