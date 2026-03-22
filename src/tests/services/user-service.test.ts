import { describe, test, expect } from "vitest"
import { Effect, Layer } from "effect"
import { UserService, UserServiceLive } from "../../services/user-service.js"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"

const mockUsers = [
  { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
  { id: "u2", name: "Bob", email: null, isGuest: true },
]

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
  select: () => ({
    from: () => ({
      where: () => Promise.resolve(mockUsers),
    }),
  }),
} as any)

const TestLayer = UserServiceLive.pipe(Layer.provide(MockDrizzle))

describe("UserService", () => {
  test("getByIds returns users", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const userService = yield* UserService
        return yield* userService.getByIds(["u1", "u2"])
      }).pipe(Effect.provide(TestLayer)),
    )

    expect(result).toHaveLength(2)
    expect(result[0].id).toBe("u1")
    expect(result[0].name).toBe("Alice")
    expect(result[0].isGuest).toBe(false)
    expect(result[1].id).toBe("u2")
    expect(result[1].isGuest).toBe(true)
  })

  test("getByIds with empty array returns empty", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const userService = yield* UserService
        return yield* userService.getByIds([])
      }).pipe(Effect.provide(TestLayer)),
    )

    expect(result).toHaveLength(0)
  })
})
