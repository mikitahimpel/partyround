import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { handleConnect, handleDisconnect } from "./ws-handler";
import { PlayerService } from "./player-service";
import { GameService } from "./game-service";
import { WsBroadcast } from "./ws-broadcast";

const makeTestLayer = (initialPlayers: any[] = []) => {
  const players = [...initialPlayers];
  let gameCreated = false;
  const broadcasts: any[] = [];

  const MockPlayerService = Layer.sync(PlayerService, () => ({
    create: ({ userId, isAdmin }: any) => {
      const p = { userId, isAdmin, status: "not-ready" as const };
      players.push(p);
      return Effect.succeed(p);
    },
    getAll: () => Effect.succeed([...players]),
    getByUserId: (userId: string) => Effect.succeed(players.find((p) => p.userId === userId)),
    updateStatus: ({ userId, status }: any) => {
      const idx = players.findIndex((p) => p.userId === userId);
      if (idx >= 0) players[idx] = { ...players[idx], status };
      return Effect.succeed(players[idx]);
    },
    remove: () => Effect.succeed(undefined as void),
  }));

  const MockGameService = Layer.sync(GameService, () => ({
    create: () => {
      gameCreated = true;
      return Effect.succeed({
        status: "waiting" as const,
        activeRound: null,
        activeRolePosition: null,
      });
    },
    get: () =>
      Effect.succeed({ status: "waiting" as const, activeRound: null, activeRolePosition: null }),
    getStarted: () => Effect.fail({ _tag: "GameNotFoundError" } as any),
    updateStatus: (status: any) =>
      Effect.succeed({ status, activeRound: null, activeRolePosition: null }),
    updateActiveRound: () =>
      Effect.succeed({ status: "planning" as const, activeRound: 1, activeRolePosition: 0 }),
    updateActiveRolePosition: () =>
      Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
  }));

  const MockBroadcast = Layer.sync(WsBroadcast, () => ({
    broadcast: (msg: any) => {
      broadcasts.push(msg);
      return Effect.void;
    },
    send: () => Effect.void,
  }));

  return {
    layer: Layer.mergeAll(MockPlayerService, MockGameService, MockBroadcast),
    players,
    broadcasts,
    isGameCreated: () => gameCreated,
  };
};

describe("WS Handler", () => {
  it("first player connects as admin and creates game", () => {
    const { layer, broadcasts, isGameCreated } = makeTestLayer();

    return Effect.gen(function* () {
      const result = yield* handleConnect("user-1");
      expect(result.userId).toBe("user-1");
      expect(result.isAdmin).toBe(true);
      expect(isGameCreated()).toBe(true);
      expect(broadcasts).toHaveLength(1);
      expect(broadcasts[0].entity).toBe("player");
      expect(broadcasts[0].action).toBe("insert");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("second player connects as non-admin", () => {
    const { layer, broadcasts } = makeTestLayer([
      { userId: "user-1", isAdmin: true, status: "ready" },
    ]);

    return Effect.gen(function* () {
      const result = yield* handleConnect("user-2");
      expect(result.userId).toBe("user-2");
      expect(result.isAdmin).toBe(false);
      expect(broadcasts).toHaveLength(1);
      expect(broadcasts[0].action).toBe("insert");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("reconnecting player resets to not-ready", () => {
    const { layer, broadcasts } = makeTestLayer([
      { userId: "user-1", isAdmin: true, status: "ready" },
    ]);

    return Effect.gen(function* () {
      const result = yield* handleConnect("user-1");
      expect(result.status).toBe("not-ready");
      expect(broadcasts[0].action).toBe("update");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("disconnect sets player to disconnected", () => {
    const { layer, players, broadcasts } = makeTestLayer([
      { userId: "user-1", isAdmin: true, status: "ready" },
    ]);

    return Effect.gen(function* () {
      yield* handleDisconnect("user-1");
      expect(players[0].status).toBe("disconnected");
      expect(broadcasts[0].action).toBe("update");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});
