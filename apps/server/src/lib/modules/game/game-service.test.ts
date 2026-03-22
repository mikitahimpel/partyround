import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameService, GameServiceLive } from "./game-service";
import { GameRepository } from "./game-repository";

let gameRows: any[] = [];

const MockGameRepository = Layer.succeed(GameRepository, {
  insert: () =>
    Effect.succeed({ id: 1, status: "waiting", activeRound: null, activeRolePosition: null }),

  findFirst: () => Effect.succeed(gameRows[0]),

  updateStatus: (status) => {
    if (gameRows[0]) gameRows[0] = { ...gameRows[0], status };
    return Effect.succeed(gameRows[0]);
  },

  updateActiveRound: ({ activeRound, status }) => {
    if (gameRows[0]) gameRows[0] = { ...gameRows[0], activeRound, status };
    return Effect.succeed(gameRows[0]);
  },

  updateActiveRolePosition: (position) => {
    if (gameRows[0]) gameRows[0] = { ...gameRows[0], activeRolePosition: position };
    return Effect.succeed(gameRows[0]);
  },
});

const TestLayer = GameServiceLive.pipe(Layer.provide(MockGameRepository));

describe("GameService", () => {
  test("create returns a game in waiting status", async () => {
    gameRows = [];
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService;
        return yield* gameService.create();
      }).pipe(Effect.provide(TestLayer)),
    );
    expect(result.status).toBe("waiting");
    expect(result.activeRound).toBe(null);
  });

  test("get returns the game", async () => {
    gameRows = [{ id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 }];
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService;
        return yield* gameService.get();
      }).pipe(Effect.provide(TestLayer)),
    );
    expect(result.status).toBe("planning");
    expect(result.activeRound).toBe(1);
  });

  test("get fails when no game exists", async () => {
    gameRows = [];
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService;
        return yield* gameService.get();
      }).pipe(Effect.provide(TestLayer), Effect.flip),
    );
    expect(result._tag).toBe("GameNotFoundError");
  });

  test("updateStatus changes game status", async () => {
    gameRows = [{ id: 1, status: "waiting", activeRound: null, activeRolePosition: null }];
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const gameService = yield* GameService;
        return yield* gameService.updateStatus("playing");
      }).pipe(Effect.provide(TestLayer)),
    );
    expect(result.status).toBe("playing");
  });
});
