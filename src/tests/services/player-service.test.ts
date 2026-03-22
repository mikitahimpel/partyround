import { describe, test, expect } from "vitest"
import { Effect, Layer } from "effect"
import { PlayerService, PlayerServiceLive } from "../../room-do/services/player-service.js"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"

let playerRows: any[] = []

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
  insert: () => ({
    values: (row: any) => ({
      returning: () => {
        playerRows.push(row)
        return Promise.resolve([row])
      },
    }),
  }),
  select: () => ({
    from: () => ({
      where: () => Promise.resolve([...playerRows]),
    }),
  }),
  update: () => ({
    set: (values: any) => ({
      where: () => ({
        returning: () => {
          if (playerRows.length > 0) playerRows[0] = { ...playerRows[0], ...values }
          return Promise.resolve([playerRows[0]])
        },
      }),
    }),
  }),
  delete: () => ({
    where: () => {
      playerRows = []
      return Promise.resolve()
    },
  }),
} as any)

const TestLayer = PlayerServiceLive.pipe(Layer.provide(MockDrizzle))

describe("PlayerService", () => {
  test("create returns a new player", async () => {
    playerRows = []
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const playerService = yield* PlayerService
        return yield* playerService.create({ userId: "user-1", isAdmin: true })
      }).pipe(Effect.provide(TestLayer)),
    )
    expect(result.userId).toBe("user-1")
    expect(result.isAdmin).toBe(true)
    expect(result.status).toBe("not-ready")
  })

  test("getAll returns all players", async () => {
    playerRows = [
      { userId: "u1", isAdmin: true, status: "ready" },
      { userId: "u2", isAdmin: false, status: "not-ready" },
    ]
    const MockDrizzleAll = Layer.succeed(SqliteDrizzle, {
      select: () => ({
        from: () => Promise.resolve([...playerRows]),
      }),
    } as any)

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const playerService = yield* PlayerService
        return yield* playerService.getAll()
      }).pipe(Effect.provide(PlayerServiceLive.pipe(Layer.provide(MockDrizzleAll)))),
    )
    expect(result).toHaveLength(2)
    expect(result[0].userId).toBe("u1")
    expect(result[1].status).toBe("not-ready")
  })

  test("updateStatus changes player status", async () => {
    playerRows = [{ userId: "u1", isAdmin: true, status: "not-ready" }]
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const playerService = yield* PlayerService
        return yield* playerService.updateStatus({ userId: "u1", status: "ready" })
      }).pipe(Effect.provide(TestLayer)),
    )
    expect(result.status).toBe("ready")
  })
})
