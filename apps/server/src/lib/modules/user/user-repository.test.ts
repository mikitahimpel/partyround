import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { UserRepository, UserRepositoryLive } from "./user-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const mockUsers = [
  { id: "u1", name: "Alice", email: "alice@test.com", isGuest: false },
  { id: "u2", name: "Bob", email: null, isGuest: true },
];

const makeMockDrizzle = (users: any[] = mockUsers) =>
  Layer.sync(
    SqliteDrizzle,
    () =>
      ({
        select: () => ({
          from: () => ({
            where: () => Promise.resolve([...users]),
          }),
        }),
      }) as any,
  );

describe("UserRepository", () => {
  it("findByIds returns matching users", () =>
    Effect.gen(function* () {
      const repo = yield* UserRepository;
      const result = yield* repo.findByIds(["u1", "u2"]);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("u1");
      expect(result[1].id).toBe("u2");
    }).pipe(
      Effect.provide(UserRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("findByIds returns empty array for empty input", () =>
    Effect.gen(function* () {
      const repo = yield* UserRepository;
      const result = yield* repo.findByIds([]);
      expect(result).toHaveLength(0);
    }).pipe(
      Effect.provide(UserRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("findNamesByIds returns matching user names", () =>
    Effect.gen(function* () {
      const repo = yield* UserRepository;
      const result = yield* repo.findNamesByIds(["u1", "u2"]);
      expect(result.map(({ id, name }) => ({ id, name }))).toEqual([
        { id: "u1", name: "Alice" },
        { id: "u2", name: "Bob" },
      ]);
    }).pipe(
      Effect.provide(UserRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("findNamesByIds returns empty array for empty input", () =>
    Effect.gen(function* () {
      const repo = yield* UserRepository;
      const result = yield* repo.findNamesByIds([]);
      expect(result).toHaveLength(0);
    }).pipe(
      Effect.provide(UserRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));
});
