import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameRepository, GameRepositoryLive } from "./game-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const makeMockDrizzle = (initialGame?: any) => {
  let row = initialGame ?? {
    status: "waiting",
    activeRound: null,
    activeRolePosition: null,
  };
  return Layer.sync(
    SqliteDrizzle,
    () =>
      ({
        insert: () => ({
          values: () => ({
            returning: () => Promise.resolve([{ ...row }]),
          }),
        }),
        select: () => ({
          from: () => Promise.resolve(row ? [{ ...row }] : []),
        }),
        update: () => ({
          set: (values: any) => ({
            returning: () => {
              row = { ...row, ...values };
              return Promise.resolve([{ ...row }]);
            },
          }),
        }),
      }) as any,
  );
};

describe("GameRepository", () => {
  it("insert returns a game", () =>
    Effect.gen(function* () {
      const repo = yield* GameRepository;
      const result = yield* repo.insert();
      expect(result.status).toBe("waiting");
      expect(result.activeRound).toBeNull();
      expect(result.activeRolePosition).toBeNull();
    }).pipe(
      Effect.provide(GameRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("findFirst returns a game when one exists", () =>
    Effect.gen(function* () {
      const repo = yield* GameRepository;
      const result = yield* repo.findFirst();
      expect(result).toBeDefined();
      expect(result!.status).toBe("playing");
    }).pipe(
      Effect.provide(
        GameRepositoryLive.pipe(
          Layer.provide(
            makeMockDrizzle({ status: "playing", activeRound: 1, activeRolePosition: 0 }),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("findFirst returns undefined when no game exists", () =>
    Effect.gen(function* () {
      const repo = yield* GameRepository;
      const result = yield* repo.findFirst();
      expect(result).toBeUndefined();
    }).pipe(
      Effect.provide(
        GameRepositoryLive.pipe(
          Layer.provide(
            Layer.sync(
              SqliteDrizzle,
              () =>
                ({
                  select: () => ({
                    from: () => Promise.resolve([]),
                  }),
                }) as any,
            ),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("updateStatus updates the game status", () =>
    Effect.gen(function* () {
      const repo = yield* GameRepository;
      const result = yield* repo.updateStatus("playing");
      expect(result.status).toBe("playing");
    }).pipe(
      Effect.provide(GameRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("updateActiveRound updates round and status", () =>
    Effect.gen(function* () {
      const repo = yield* GameRepository;
      const result = yield* repo.updateActiveRound({ activeRound: 2, status: "planning" });
      expect(result.activeRound).toBe(2);
      expect(result.status).toBe("planning");
    }).pipe(
      Effect.provide(GameRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));

  it("updateActiveRolePosition updates position", () =>
    Effect.gen(function* () {
      const repo = yield* GameRepository;
      const result = yield* repo.updateActiveRolePosition(3);
      expect(result.activeRolePosition).toBe(3);
    }).pipe(
      Effect.provide(GameRepositoryLive.pipe(Layer.provide(makeMockDrizzle()))),
      Effect.runPromise,
    ));
});
