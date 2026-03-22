import { Context, Effect, Layer } from "effect"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import { game } from "@party-games/db/schema/game"
import type { Game, GameStatus, StartedGame } from "@party-games/schema"
import { GameNotFoundError, GameNotStartedError } from "./game-errors"
import { DatabaseError } from "../../core"

export class GameService extends Context.Tag("GameService")<
  GameService,
  {
    readonly create: () => Effect.Effect<Game, DatabaseError>
    readonly get: () => Effect.Effect<Game, GameNotFoundError | DatabaseError>
    readonly getStarted: () => Effect.Effect<StartedGame, GameNotFoundError | GameNotStartedError | DatabaseError>
    readonly updateStatus: (status: GameStatus) => Effect.Effect<Game, DatabaseError>
    readonly updateActiveRound: (args: { activeRound: number; status: GameStatus }) => Effect.Effect<StartedGame, DatabaseError>
    readonly updateActiveRolePosition: (position: number) => Effect.Effect<StartedGame, DatabaseError>
  }
>() {}

export const GameServiceLive = Layer.effect(
  GameService,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle

    const mapRow = (row: typeof game.$inferSelect): Game => ({
      // Drizzle enum columns type as string union at definition, safe to assign
      status: row.status as GameStatus,
      activeRound: row.activeRound ?? null,
      activeRolePosition: row.activeRolePosition ?? null,
    })

    const toStartedGame = (g: Game): StartedGame => ({
      status: g.status as StartedGame["status"],
      activeRound: g.activeRound!,
      activeRolePosition: g.activeRolePosition!,
    })

    return {
      create: () =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(game).values({}).returning()
            return mapRow(row)
          },
          catch: (e) => new DatabaseError({ message: String(e) }),
        }),

      get: () => {
        const query = Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(game)
            return rows.length === 0 ? undefined : mapRow(rows[0])
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        })
        return Effect.flatMap(query, (g): Effect.Effect<Game, GameNotFoundError> =>
          g === undefined ? Effect.fail(new GameNotFoundError()) : Effect.succeed(g),
        )
      },

      getStarted: () => {
        const query = Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(game)
            return rows.length === 0 ? undefined : mapRow(rows[0])
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        })
        return Effect.flatMap(query, (g): Effect.Effect<StartedGame, GameNotFoundError | GameNotStartedError> => {
          if (g === undefined) return Effect.fail(new GameNotFoundError())
          if (g.status === "waiting") return Effect.fail(new GameNotStartedError())
          return Effect.succeed(toStartedGame(g))
        })
      },

      updateStatus: (status) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ status }).returning()
            return mapRow(row)
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateActiveRound: ({ activeRound, status }) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRound, status }).returning()
            return toStartedGame(mapRow(row))
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateActiveRolePosition: (position) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRolePosition: position }).returning()
            return toStartedGame(mapRow(row))
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    }
  }),
)
