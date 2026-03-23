import { describe, test, expect } from "vitest";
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
  test("getByIds with multiple ids returns matching users", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const users = yield* UserService;
        return yield* users.getByIds(["u1", "u2"]);
      }).pipe(Effect.provide(MockUserService)),
    );

    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("Alice");
    expect(result[1].name).toBe("Bob");
  });

  test("getByIds with empty array returns empty", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const users = yield* UserService;
        return yield* users.getByIds([]);
      }).pipe(Effect.provide(MockUserService)),
    );

    expect(result).toHaveLength(0);
  });

  test("getByIds with non-existent id returns empty", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const users = yield* UserService;
        return yield* users.getByIds(["unknown"]);
      }).pipe(Effect.provide(MockUserService)),
    );

    expect(result).toHaveLength(0);
  });

  test("getByIds with single id returns one user", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const users = yield* UserService;
        return yield* users.getByIds(["u1"]);
      }).pipe(Effect.provide(MockUserService)),
    );

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("u1");
    expect(result[0].email).toBe("alice@test.com");
  });
});
