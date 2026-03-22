import { Context, Effect, Layer } from "effect"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import { game } from "@party-games/db/schema/game"
import type { Game, GameStatus, StartedGame } from "@party-games/schema"

export class GameNotFoundError {
  readonly _tag = "GameNotFoundError"
}

export class GameNotStartedError {
  readonly _tag = "GameNotStartedError"
}

export class NotEnoughPlayersError {
  readonly _tag = "NotEnoughPlayersError"
}

export class PlayersNotReadyError {
  readonly _tag = "PlayersNotReadyError"
}

export class PlayerNotAdminError {
  readonly _tag = "PlayerNotAdminError"
}

export class DbError {
  readonly _tag = "DbError"
  constructor(readonly message: string) {}
}

export class GameService extends Context.Tag("GameService")<
  GameService,
  {
    readonly create: () => Effect.Effect<Game, DbError>
    readonly get: () => Effect.Effect<Game, GameNotFoundError | DbError>
    readonly getStarted: () => Effect.Effect<StartedGame, GameNotFoundError | GameNotStartedError | DbError>
    readonly updateStatus: (status: GameStatus) => Effect.Effect<Game, DbError>
    readonly updateActiveRound: (args: { activeRound: number; status: GameStatus }) => Effect.Effect<StartedGame, DbError>
    readonly updateActiveRolePosition: (position: number) => Effect.Effect<StartedGame, DbError>
  }
>() {}

export const GameServiceLive = Layer.effect(
  GameService,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle

    const mapRow = (row: typeof game.$inferSelect): Game => ({
      status: row.status as GameStatus,
      activeRound: row.activeRound ?? null,
      activeRolePosition: row.activeRolePosition ?? null,
    })

    return {
      create: () =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(game).values({}).returning()
            return mapRow(row)
          },
          catch: (e) => new DbError(String(e)),
        }),

      get: () =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(game)
            if (rows.length === 0) throw new GameNotFoundError()
            return mapRow(rows[0])
          },
          catch: (e) => {
            if (e instanceof GameNotFoundError) return e
            return new DbError(String(e))
          },
        }).pipe(
          Effect.flatMap((r) =>
            r instanceof GameNotFoundError ? Effect.fail(r) : Effect.succeed(r),
          ),
        ),

      getStarted: () =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(game)
            if (rows.length === 0) throw new GameNotFoundError()
            const g = mapRow(rows[0])
            if (g.status === "waiting") throw new GameNotStartedError()
            return g as StartedGame
          },
          catch: (e) => {
            if (e instanceof GameNotFoundError) return e
            if (e instanceof GameNotStartedError) return e
            return new DbError(String(e))
          },
        }).pipe(
          Effect.flatMap((r) =>
            r instanceof GameNotFoundError || r instanceof GameNotStartedError
              ? Effect.fail(r)
              : Effect.succeed(r),
          ),
        ),

      updateStatus: (status) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ status }).returning()
            return mapRow(row)
          },
          catch: (e) => new DbError(String(e)),
        }),

      updateActiveRound: ({ activeRound, status }) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRound, status }).returning()
            return mapRow(row) as StartedGame
          },
          catch: (e) => new DbError(String(e)),
        }),

      updateActiveRolePosition: (position) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRolePosition: position }).returning()
            return mapRow(row) as StartedGame
          },
          catch: (e) => new DbError(String(e)),
        }),
    }
  }),
)
