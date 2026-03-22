import { describe, test, expect } from "vitest"
import { Effect, Layer } from "effect"
import { RoomService, RoomServiceLive } from "../../services/room-service.js"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"

const rooms: any[] = []

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
  insert: () => ({
    values: (row: any) => ({
      returning: () => {
        rooms.push(row)
        return Promise.resolve([row])
      },
    }),
  }),
  select: () => ({
    from: () => ({
      where: () => Promise.resolve(rooms),
    }),
  }),
} as any)

const TestLayer = RoomServiceLive.pipe(Layer.provide(MockDrizzle))

describe("RoomService", () => {
  test("create returns a room with generated code", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const roomService = yield* RoomService
        return yield* roomService.create({
          name: "Test Room",
          mode: "quiz",
          settings: { maxPlayers: 8 },
          createdBy: "user-1",
        })
      }).pipe(Effect.provide(TestLayer)),
    )

    expect(result.name).toBe("Test Room")
    expect(result.mode).toBe("quiz")
    expect(result.code).toBeDefined()
    expect(result.code.length).toBe(6)
    expect(result.maxPlayers).toBe(8)
    expect(result.createdBy).toBe("user-1")
    expect(result.status).toBe("created")
  })
})
