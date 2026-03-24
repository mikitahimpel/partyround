import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { PlayerService, PlayerServiceLive } from "./player-service";
import { PlayerRepository } from "./player-repository";

const makePlayerRepoLayer = (initialRows: any[] = []) => {
  const rows = [...initialRows];
  return Layer.sync(PlayerRepository, () => ({
    insert: (args: any) => {
      rows.push(args);
      return Effect.succeed(args);
    },
    findAll: () => Effect.succeed([...rows]),
    findByUserId: (userId: string) => Effect.succeed(rows.find((r) => r.userId === userId)),
    updateStatus: (userId: string, status: string) => {
      const idx = rows.findIndex((r) => r.userId === userId);
      if (idx >= 0) rows[idx] = { ...rows[idx], status };
      return Effect.succeed(rows[idx]);
    },
    remove: () => Effect.succeed(undefined as void),
  }));
};

describe("PlayerService", () => {
  it("create returns a new player", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.create({ userId: "user-1", isAdmin: true });
      expect(result.userId).toBe("user-1");
      expect(result.isAdmin).toBe(true);
      expect(result.status).toBe("not-ready");
    }).pipe(
      Effect.provide(PlayerServiceLive.pipe(Layer.provide(makePlayerRepoLayer()))),
      Effect.runPromise,
    ));

  it("getAll returns all players", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.getAll();
      expect(result).toHaveLength(2);
      expect(result[0].userId).toBe("u1");
      expect(result[1].status).toBe("not-ready");
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(
            makePlayerRepoLayer([
              { userId: "u1", isAdmin: true, status: "ready" },
              { userId: "u2", isAdmin: false, status: "not-ready" },
            ]),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("updateStatus changes player status", () =>
    Effect.gen(function* () {
      const playerService = yield* PlayerService;
      const result = yield* playerService.updateStatus({ userId: "u1", status: "ready" });
      expect(result.status).toBe("ready");
    }).pipe(
      Effect.provide(
        PlayerServiceLive.pipe(
          Layer.provide(
            makePlayerRepoLayer([{ userId: "u1", isAdmin: true, status: "not-ready" }]),
          ),
        ),
      ),
      Effect.runPromise,
    ));
});
