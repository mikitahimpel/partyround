import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { UserService, UserServiceLive } from "./user-service";
import { UserRepository } from "./user-repository";

const mockUsers = [
  { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
  { id: "u2", name: "Bob", email: null, isGuest: true },
];

const MockUserRepository = Layer.succeed(UserRepository, {
  findByIds: (ids) => Effect.succeed(ids.length === 0 ? [] : mockUsers),
});

const TestLayer = UserServiceLive.pipe(Layer.provide(MockUserRepository));

describe("UserService", () => {
  test("getByIds returns users", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const userService = yield* UserService;
        return yield* userService.getByIds(["u1", "u2"]);
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("u1");
    expect(result[0].name).toBe("Alice");
    expect(result[0].isGuest).toBe(false);
    expect(result[1].id).toBe("u2");
    expect(result[1].isGuest).toBe(true);
  });

  test("getByIds with empty array returns empty", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const userService = yield* UserService;
        return yield* userService.getByIds([]);
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toHaveLength(0);
  });
});
