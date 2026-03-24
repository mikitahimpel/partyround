import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { UserService } from "./user-service";

const mockUsers = [
  { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
  { id: "u2", name: "Bob", email: null, isGuest: true },
];

const MockUserService = Layer.succeed(UserService, {
  getByIds: (ids) =>
    Effect.succeed(ids.length === 0 ? [] : mockUsers.filter((u) => ids.includes(u.id))),
});

describe("user-routes logic", () => {
  it("getByIds with multiple ids returns matching users", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds(["u1", "u2"]);
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe("Alice");
      expect(result[1].name).toBe("Bob");
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));

  it("getByIds with empty array returns empty", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds([]);
      expect(result).toHaveLength(0);
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));

  it("getByIds with non-existent id returns empty", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds(["unknown"]);
      expect(result).toHaveLength(0);
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));

  it("getByIds with single id returns one user", () =>
    Effect.gen(function* () {
      const users = yield* UserService;
      const result = yield* users.getByIds(["u1"]);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("u1");
      expect(result[0].email).toBe("alice@test.com");
    }).pipe(Effect.provide(MockUserService), Effect.runPromise));
});
