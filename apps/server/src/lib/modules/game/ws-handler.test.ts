import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { handleConnect, handleDisconnect } from "./ws-handler";
import { PlayerService } from "./player-service";
import { GameService } from "./game-service";
import { WsBroadcast } from "./ws-broadcast";
import { GameEngine } from "@party-games/server-core";

let players: any[] = [];
let gameCreated = false;
const broadcasts: any[] = [];

const MockPlayerService = Layer.succeed(PlayerService, {
  create: ({ userId, isAdmin }) => {
    const p = { userId, isAdmin, status: "not-ready" as const };
    players.push(p);
    return Effect.succeed(p);
  },
  getAll: () => Effect.succeed([...players]),
  getByUserId: (userId) => Effect.succeed(players.find((p) => p.userId === userId)),
  updateStatus: ({ userId, status }) => {
    const idx = players.findIndex((p) => p.userId === userId);
    if (idx >= 0) players[idx] = { ...players[idx], status };
    return Effect.succeed(players[idx]);
  },
  remove: () => Effect.succeed(undefined as void),
});

const MockGameService = Layer.succeed(GameService, {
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
  updateStatus: (status) => Effect.succeed({ status, activeRound: null, activeRolePosition: null }),
  updateActiveRound: () =>
    Effect.succeed({ status: "planning" as const, activeRound: 1, activeRolePosition: 0 }),
  updateActiveRolePosition: () =>
    Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
});

const MockBroadcast = Layer.succeed(WsBroadcast, {
  broadcast: (msg) => {
    broadcasts.push(msg);
    return Effect.void;
  },
  send: () => Effect.void,
});

const TestLayer = Layer.mergeAll(MockPlayerService, MockGameService, MockBroadcast);

describe("WS Handler", () => {
  test("first player connects as admin and creates game", async () => {
    players = [];
    gameCreated = false;
    broadcasts.length = 0;

    const result = await Effect.runPromise(handleConnect("user-1").pipe(Effect.provide(TestLayer)));

    expect(result.userId).toBe("user-1");
    expect(result.isAdmin).toBe(true);
    expect(gameCreated).toBe(true);
    expect(broadcasts).toHaveLength(1);
    expect(broadcasts[0].entity).toBe("player");
    expect(broadcasts[0].action).toBe("insert");
  });

  test("second player connects as non-admin", async () => {
    players = [{ userId: "user-1", isAdmin: true, status: "ready" }];
    broadcasts.length = 0;

    const result = await Effect.runPromise(handleConnect("user-2").pipe(Effect.provide(TestLayer)));

    expect(result.userId).toBe("user-2");
    expect(result.isAdmin).toBe(false);
    expect(broadcasts).toHaveLength(1);
    expect(broadcasts[0].action).toBe("insert");
  });

  test("reconnecting player resets to not-ready", async () => {
    players = [{ userId: "user-1", isAdmin: true, status: "ready" }];
    broadcasts.length = 0;

    const result = await Effect.runPromise(handleConnect("user-1").pipe(Effect.provide(TestLayer)));

    expect(result.status).toBe("not-ready");
    expect(broadcasts[0].action).toBe("update");
  });

  test("disconnect sets player to disconnected", async () => {
    players = [{ userId: "user-1", isAdmin: true, status: "ready" }];
    broadcasts.length = 0;

    await Effect.runPromise(handleDisconnect("user-1").pipe(Effect.provide(TestLayer)));

    expect(players[0].status).toBe("disconnected");
    expect(broadcasts[0].action).toBe("update");
  });
});
