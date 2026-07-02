import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { UserService, UserServiceLive } from "./user-service";
import { UserRepository } from "./user-repository";

const mockUsers = [
  { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
  { id: "u2", name: "Bob", email: null, isGuest: true },
];

const MockUserRepository = Layer.succeed(UserRepository, {
  findByIds: (ids) => Effect.succeed(ids.length === 0 ? [] : mockUsers),
  findNamesByIds: (ids) =>
    Effect.succeed(
      ids.length === 0 ? [] : mockUsers.map(({ id, name }) => ({ id, name })),
    ),
});

const TestLayer = UserServiceLive.pipe(Layer.provide(MockUserRepository));

describe("UserService", () => {
  it("getByIds returns users", () =>
    Effect.gen(function* () {
      const userService = yield* UserService;
      const result = yield* userService.getByIds(["u1", "u2"]);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("u1");
      expect(result[0].name).toBe("Alice");
      expect(result[0].isGuest).toBe(false);
      expect(result[1].id).toBe("u2");
      expect(result[1].isGuest).toBe(true);
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("getByIds with empty array returns empty", () =>
    Effect.gen(function* () {
      const userService = yield* UserService;
      const result = yield* userService.getByIds([]);
      expect(result).toHaveLength(0);
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));
});
