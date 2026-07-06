import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { handleConnect, handleWsMessage } from "./ws-handler";
import { GameServiceLive } from "./game-service";
import { PlayerServiceLive } from "./player-service";
import { GameRepository } from "./game-repository";
import { PlayerRepository } from "./player-repository";
import { RoleRepository } from "./role-repository";
import { WsBroadcast } from "./ws-broadcast";
import { WhoAmIEngineLive } from "./engine/who-am-i";
import { UserNameLookup } from "../user/user-service";

const MockUserNameLookup = Layer.succeed(UserNameLookup, {
  getName: (userId: string) => Effect.succeed(userId),
  getNames: (userIds: ReadonlyArray<string>) =>
    Effect.succeed(new Map(userIds.map((id) => [id, id] as const)) as ReadonlyMap<string, string>),
});

const makeTestLayer = () => {
  let gameRow: any;
  const playerRows: any[] = [];
  const roleRows: any[] = [];
  const broadcasts: any[] = [];

  const MockGameRepo = Layer.sync(GameRepository, () => ({
    insert: () => {
      gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
      return Effect.succeed(gameRow);
    },
    findFirst: () => Effect.succeed(gameRow),
    updateStatus: (status: any) => {
      gameRow = { ...gameRow, status };
      return Effect.succeed(gameRow);
    },
    updateActiveRound: ({ activeRound, status }: any) => {
      gameRow = { ...gameRow, activeRound, status };
      return Effect.succeed(gameRow);
    },
    updateActiveRolePosition: (position: any) => {
      gameRow = { ...gameRow, activeRolePosition: position };
      return Effect.succeed(gameRow);
    },
  }));

  const MockPlayerRepo = Layer.sync(PlayerRepository, () => ({
    insert: (args: any) => {
      playerRows.push(args);
      return Effect.succeed(args);
    },
    findAll: () => Effect.succeed([...playerRows]),
    findByUserId: (userId: string) => Effect.succeed(playerRows.find((r) => r.userId === userId)),
    updateStatus: (userId: string, status: string) => {
      const idx = playerRows.findIndex((r) => r.userId === userId);
      if (idx >= 0) playerRows[idx] = { ...playerRows[idx], status };
      return Effect.succeed(playerRows[idx]);
    },
    remove: () => Effect.succeed(undefined as void),
  }));

  const MockRoleRepo = Layer.sync(RoleRepository, () => ({
    create: (args: any) => {
      const role = { ...args, name: null, isGuessed: false };
      roleRows.push(role);
      return Effect.succeed(role);
    },
    getAllByRound: (round: number) => Effect.succeed(roleRows.filter((r) => r.round === round)),
    getUnguessedByRound: (round: number) =>
      Effect.succeed(
        roleRows
          .filter((r) => r.round === round && !r.isGuessed)
          .sort((a, b) => a.position - b.position),
      ),
    getByUserAndRound: (userId: string, round: number) =>
      Effect.succeed(roleRows.find((r) => r.createdTo === userId && r.round === round)),
    updateName: (userId: string, name: string) => {
      const role = roleRows.find((r) => r.createdBy === userId && !r.name);
      if (role) role.name = name;
      return Effect.succeed(role);
    },
    markAsGuessed: (userId: string, round: number) => {
      const role = roleRows.find((r) => r.createdTo === userId && r.round === round);
      if (role) role.isGuessed = true;
      return Effect.succeed(role);
    },
  }));

  const MockBroadcast = Layer.sync(WsBroadcast, () => ({
    broadcast: (msg: any) => {
      broadcasts.push(msg);
      return Effect.void;
    },
    broadcastPerUser: (makeMessage: any) => {
      const msg = makeMessage(undefined);
      if (msg) broadcasts.push(msg);
      return Effect.void;
    },
    send: () => Effect.void,
  }));

  const playerServiceLayer = PlayerServiceLive.pipe(
    Layer.provide(Layer.mergeAll(MockPlayerRepo, MockUserNameLookup)),
  );

  const layer = Layer.mergeAll(
    WhoAmIEngineLive.pipe(
      Layer.provide(
        Layer.mergeAll(
          GameServiceLive.pipe(Layer.provide(MockGameRepo)),
          playerServiceLayer,
          MockRoleRepo,
          MockBroadcast,
        ),
      ),
    ),
    GameServiceLive.pipe(Layer.provide(MockGameRepo)),
    playerServiceLayer,
    MockBroadcast,
  );

  return {
    layer,
    getGameRow: () => gameRow,
    playerRows,
    roleRows,
    broadcasts,
  };
};

describe("Game Integration: connect -> ready -> start -> play", () => {
  it("two players connect, both ready, admin starts, engine creates roles", () => {
    const { layer, getGameRow, playerRows, roleRows, broadcasts } = makeTestLayer();

    return Effect.gen(function* () {
      // Step 1: Owner connects (becomes admin, creates game)
      const player1 = yield* handleConnect("admin-1", "admin-1");
      expect(player1.userId).toBe("admin-1");
      expect(player1.isAdmin).toBe(true);
      expect(getGameRow()).toBeDefined();
      expect(getGameRow().status).toBe("waiting");

      // Step 2: Second player connects
      const player2 = yield* handleConnect("player-2", "admin-1");
      expect(player2.userId).toBe("player-2");
      expect(player2.isAdmin).toBe(false);
      expect(playerRows).toHaveLength(2);
      broadcasts.length = 0;

      // Step 3: Both players ready up via action messages
      const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });
      yield* handleWsMessage("admin-1", readyMsg);
      expect(playerRows.find((p) => p.userId === "admin-1")!.status).toBe("ready");

      yield* handleWsMessage("player-2", readyMsg);
      expect(playerRows.find((p) => p.userId === "player-2")!.status).toBe("ready");
      broadcasts.length = 0;

      // Step 4: Admin starts the game
      const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });
      yield* handleWsMessage("admin-1", startMsg);

      // After start, game should be in "planning" status
      expect(getGameRow().status).toBe("planning");
      expect(getGameRow().activeRound).toBe(1);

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
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("non-admin cannot start the game", () => {
    const { layer } = makeTestLayer();

    return Effect.gen(function* () {
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");

      const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);

      const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });
      const result = (yield* handleWsMessage("player-2", startMsg)) as any;

      expect(result.type).toBe("error");
      expect(result.code).toBe("UNAUTHORIZED");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("start fails when not all players are ready", () => {
    const { layer } = makeTestLayer();

    return Effect.gen(function* () {
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");

      const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });
      yield* handleWsMessage("admin-1", readyMsg);

      const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });
      const result = (yield* handleWsMessage("admin-1", startMsg)) as any;

      expect(result.type).toBe("error");
      expect(result.code).toBe("PLAYERS_NOT_READY");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});
