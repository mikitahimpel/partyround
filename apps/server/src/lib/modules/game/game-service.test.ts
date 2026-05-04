import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameService, GameServiceLive } from "./game-service";
import { GameRepository } from "./game-repository";

const makeGameRepoLayer = (initialRows: any[] = []) => {
  const rows = [...initialRows];
  return Layer.sync(GameRepository, () => ({
    insert: () => {
      const game = {
        id: 1,
        status: "waiting" as const,
        activeRound: null,
        activeRolePosition: null,
      };
      rows.push(game);
      return Effect.succeed(game);
    },
    findFirst: () => Effect.succeed(rows[0]),
    updateStatus: (status: any) => {
      if (rows[0]) rows[0] = { ...rows[0], status };
      return Effect.succeed(rows[0]);
    },
    updateActiveRound: ({ activeRound, status }: any) => {
      if (rows[0]) rows[0] = { ...rows[0], activeRound, status };
      return Effect.succeed(rows[0]);
    },
    updateActiveRolePosition: (position: any) => {
      if (rows[0]) rows[0] = { ...rows[0], activeRolePosition: position };
      return Effect.succeed(rows[0]);
    },
  }));
};

describe("GameService", () => {
  it("create returns a game in waiting status", () =>
    Effect.gen(function* () {
      const gameService = yield* GameService;
      const result = yield* gameService.create();
      expect(result.status).toBe("waiting");
      expect(result.activeRound).toBe(null);
    }).pipe(
      Effect.provide(GameServiceLive.pipe(Layer.provide(makeGameRepoLayer()))),
      Effect.runPromise,
    ));

  it("get returns the game", () =>
    Effect.gen(function* () {
      const gameService = yield* GameService;
      const result = yield* gameService.get();
      expect(result.status).toBe("planning");
      expect(result.activeRound).toBe(1);
    }).pipe(
      Effect.provide(
        GameServiceLive.pipe(
          Layer.provide(
            makeGameRepoLayer([
              { id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("get fails when no game exists", () =>
    Effect.gen(function* () {
      const gameService = yield* GameService;
      const error = yield* gameService.get().pipe(Effect.flip);
      expect(error._tag).toBe("GameNotFoundError");
    }).pipe(
      Effect.provide(GameServiceLive.pipe(Layer.provide(makeGameRepoLayer()))),
      Effect.runPromise,
    ));

  it("updateStatus changes game status", () =>
    Effect.gen(function* () {
      const gameService = yield* GameService;
      const result = yield* gameService.updateStatus("playing");
      expect(result.status).toBe("playing");
    }).pipe(
      Effect.provide(
        GameServiceLive.pipe(
          Layer.provide(
            makeGameRepoLayer([
              { id: 1, status: "waiting", activeRound: null, activeRolePosition: null },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));
});
