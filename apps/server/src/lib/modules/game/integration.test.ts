import { describe, test, expect, beforeEach } from "vitest";
import { Effect, Layer } from "effect";
import { handleConnect, handleWsMessage } from "./ws-handler";
import { GameService, GameServiceLive } from "./game-service";
import { PlayerService, PlayerServiceLive } from "./player-service";
import { GameRepository } from "./game-repository";
import { PlayerRepository } from "./player-repository";
import { RoleRepository } from "./role-repository";
import { WsBroadcast } from "./ws-broadcast";
import { GameEngine } from "@party-games/server-core";
import { WhoAmIEngineLive } from "./engine/who-am-i";

// In-memory stores for mock repositories
let gameRow: any;
let playerRows: any[];
let roleRows: any[];
let broadcasts: any[];

const MockGameRepo = Layer.succeed(GameRepository, {
  insert: () => {
    gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
    return Effect.succeed(gameRow);
  },
  findFirst: () => Effect.succeed(gameRow),
  updateStatus: (status) => {
    gameRow = { ...gameRow, status };
    return Effect.succeed(gameRow);
  },
  updateActiveRound: ({ activeRound, status }) => {
    gameRow = { ...gameRow, activeRound, status };
    return Effect.succeed(gameRow);
  },
  updateActiveRolePosition: (position) => {
    gameRow = { ...gameRow, activeRolePosition: position };
    return Effect.succeed(gameRow);
  },
});

const MockPlayerRepo = Layer.succeed(PlayerRepository, {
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

const MockRoleRepo = Layer.succeed(RoleRepository, {
  create: (args) => {
    const role = { ...args, name: null, isGuessed: false };
    roleRows.push(role);
    return Effect.succeed(role);
  },
  getAllByRound: (round) => Effect.succeed(roleRows.filter((r) => r.round === round)),
  getUnguessedByRound: (round) =>
    Effect.succeed(
      roleRows
        .filter((r) => r.round === round && !r.isGuessed)
        .sort((a, b) => a.position - b.position),
    ),
  getByUserAndRound: (userId, round) =>
    Effect.succeed(roleRows.find((r) => r.createdTo === userId && r.round === round)),
  updateName: (userId, name) => {
    const role = roleRows.find((r) => r.createdBy === userId && !r.name);
    if (role) role.name = name;
    return Effect.succeed(role);
  },
  markAsGuessed: (userId, round) => {
    const role = roleRows.find((r) => r.createdTo === userId && r.round === round);
    if (role) role.isGuessed = true;
    return Effect.succeed(role);
  },
});

const MockBroadcast = Layer.succeed(WsBroadcast, {
  broadcast: (msg) => {
    broadcasts.push(msg);
    return Effect.void;
  },
  send: () => Effect.void,
});

const TestLayer = Layer.mergeAll(
  WhoAmIEngineLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        GameServiceLive.pipe(Layer.provide(MockGameRepo)),
        PlayerServiceLive.pipe(Layer.provide(MockPlayerRepo)),
        MockRoleRepo,
        MockBroadcast,
      ),
    ),
  ),
  GameServiceLive.pipe(Layer.provide(MockGameRepo)),
  PlayerServiceLive.pipe(Layer.provide(MockPlayerRepo)),
  MockBroadcast,
);

const run = <A, E>(
  effect: Effect.Effect<A, E, GameEngine | GameService | PlayerService | WsBroadcast>,
) => Effect.runPromise(effect.pipe(Effect.provide(TestLayer)));

describe("Game Integration: connect -> ready -> start -> play", () => {
  beforeEach(() => {
    gameRow = undefined;
    playerRows = [];
    roleRows = [];
    broadcasts = [];
  });

  test("two players connect, both ready, admin starts, engine creates roles", async () => {
    // Step 1: First player connects (becomes admin, creates game)
    const player1 = await run(handleConnect("admin-1"));
    expect(player1.userId).toBe("admin-1");
    expect(player1.isAdmin).toBe(true);
    expect(gameRow).toBeDefined();
    expect(gameRow.status).toBe("waiting");

    // Step 2: Second player connects
    const player2 = await run(handleConnect("player-2"));
    expect(player2.userId).toBe("player-2");
    expect(player2.isAdmin).toBe(false);

    expect(playerRows).toHaveLength(2);
    broadcasts.length = 0;

    // Step 3: Both players ready up via action messages
    const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });

    await run(handleWsMessage("admin-1", readyMsg));
    expect(playerRows.find((p) => p.userId === "admin-1")!.status).toBe("ready");

    await run(handleWsMessage("player-2", readyMsg));
    expect(playerRows.find((p) => p.userId === "player-2")!.status).toBe("ready");

    broadcasts.length = 0;

    // Step 4: Admin starts the game
    const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });
    await run(handleWsMessage("admin-1", startMsg));

    // After start, game should be in "planning" status
    expect(gameRow.status).toBe("planning");
    expect(gameRow.activeRound).toBe(1);

    // Roles should have been created for both players
    expect(roleRows).toHaveLength(2);

    // Each role should have a createdBy and createdTo that are different
    for (const role of roleRows) {
      expect(role.createdBy).not.toBe(role.createdTo);
      expect(role.round).toBe(1);
      expect(role.name).toBe(null);
      expect(role.isGuessed).toBe(false);
    }

    // Broadcasts should include game update and role inserts
    const gameUpdates = broadcasts.filter((b) => b.entity === "game");
    const roleInserts = broadcasts.filter((b) => b.entity === "role" && b.action === "insert");
    expect(gameUpdates.length).toBeGreaterThanOrEqual(1);
    expect(roleInserts).toHaveLength(2);
  });

  test("non-admin cannot start the game", async () => {
    // Two players connect
    await run(handleConnect("admin-1"));
    await run(handleConnect("player-2"));

    // Both ready
    const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });
    await run(handleWsMessage("admin-1", readyMsg));
    await run(handleWsMessage("player-2", readyMsg));

    // Non-admin tries to start -> should get error response
    const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });
    const result = (await run(handleWsMessage("player-2", startMsg))) as any;

    expect(result.error).toBeDefined();
    expect(result.code).toBe("NOT_ADMIN");
  });

  test("start fails when not all players are ready", async () => {
    await run(handleConnect("admin-1"));
    await run(handleConnect("player-2"));

    // Only admin readies up
    const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });
    await run(handleWsMessage("admin-1", readyMsg));

    // Admin tries to start
    const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });
    const result = (await run(handleWsMessage("admin-1", startMsg))) as any;

    expect(result.error).toBeDefined();
    expect(result.code).toBe("PLAYERS_NOT_READY");
  });
});
