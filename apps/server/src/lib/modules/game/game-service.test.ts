import { describe, test, expect } from "vitest"
import { Effect, Layer } from "effect"
import { GameService, GameServiceLive } from "./game-service"
import { GameNotFoundError } from "./game-errors"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"

let gameRows: any[] = []

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
  insert: () => ({
    values: (row: any) => ({
      returning: () => {
        const newRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null, ...row }
        gameRows.push(newRow)
        return Promise.resolve([newRow])
      },
    }),
  }),
  select: () => ({
    from: () => Promise.resolve([...gameRows]),
  }),
  update: () => ({
    set: (values: any) => ({
      returning: () => {
        if (gameRows.length > 0) gameRows[0] = { ...gameRows[0], ...values }
        return Promise.resolve([gameRows[0]])
      },
    }),
  }),
} as any)

const TestLayer = GameServiceLive.pipe(Layer.provide(MockDrizzle))

describe("GameService", () => {
  test("create returns a game in waiting status", async () => {
    gameRows = []
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService
        return yield* gameService.create()
      }).pipe(Effect.provide(TestLayer)),
    )
    expect(result.status).toBe("waiting")
    expect(result.activeRound).toBe(null)
  })

  test("get returns the game", async () => {
    gameRows = [{ id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 }]
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService
        return yield* gameService.get()
      }).pipe(Effect.provide(TestLayer)),
    )
    expect(result.status).toBe("planning")
    expect(result.activeRound).toBe(1)
  })

  test("get fails when no game exists", async () => {
    gameRows = []
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService
        return yield* gameService.get()
      }).pipe(Effect.provide(TestLayer), Effect.flip),
    )
    expect(result._tag).toBe("GameNotFoundError")
  })

  test("updateStatus changes game status", async () => {
    gameRows = [{ id: 1, status: "waiting", activeRound: null, activeRolePosition: null }]
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService
        return yield* gameService.updateStatus("playing")
      }).pipe(Effect.provide(TestLayer)),
    )
    expect(result.status).toBe("playing")
  })
})
