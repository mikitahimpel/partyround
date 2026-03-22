import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { PlayerService, PlayerServiceLive } from "./player-service";
import { PlayerRepository } from "./player-repository";

let playerRows: any[] = [];

const MockPlayerRepository = Layer.succeed(PlayerRepository, {
  insert: (args) => {
    playerRows.push(args);
    return Effect.succeed(args);
  },
  findAll: () => Effect.succeed([...playerRows]),
  findByUserId: (userId) => Effect.succeed(playerRows.find((r) => r.userId === userId)),
  updateStatus: (userId, status) => {
    const idx = playerRows.findIndex((r) => r.userId === userId);
    if (idx >= 0) playerRows[idx] = { ...playerRows[idx], status };
    return Effect.succeed(playerRows[idx]);
  },
  remove: () => Effect.succeed(undefined as void),
});

const TestLayer = PlayerServiceLive.pipe(Layer.provide(MockPlayerRepository));

describe("PlayerService", () => {
  test("create returns a new player", async () => {
    playerRows = [];
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const playerService = yield* PlayerService;
        return yield* playerService.create({ userId: "user-1", isAdmin: true });
      }).pipe(Effect.provide(TestLayer)),
    );
    expect(result.userId).toBe("user-1");
    expect(result.isAdmin).toBe(true);
    expect(result.status).toBe("not-ready");
  });

  test("getAll returns all players", async () => {
    playerRows = [
      { userId: "u1", isAdmin: true, status: "ready" },
      { userId: "u2", isAdmin: false, status: "not-ready" },
    ];
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const playerService = yield* PlayerService;
        return yield* playerService.getAll();
      }).pipe(Effect.provide(TestLayer)),
    );
    expect(result).toHaveLength(2);
    expect(result[0].userId).toBe("u1");
    expect(result[1].status).toBe("not-ready");
  });

  test("updateStatus changes player status", async () => {
    playerRows = [{ userId: "u1", isAdmin: true, status: "not-ready" }];
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const playerService = yield* PlayerService;
        return yield* playerService.updateStatus({ userId: "u1", status: "ready" });
      }).pipe(Effect.provide(TestLayer)),
    );
    expect(result.status).toBe("ready");
  });
});
