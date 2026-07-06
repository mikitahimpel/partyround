import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameEngine } from "@partyround/schema";
import {
  authorizeStateAccess,
  getRoomAdmission,
  handleConnect,
  handleDisconnect,
  handleWsMessage,
  shouldMarkPlayerDisconnected,
} from "./ws-handler";
import { PlayerService, PlayerServiceLive } from "./player-service";
import { PlayerRepository } from "./player-repository";
import { UserNameLookup } from "../user/user-service";
import { GameService } from "./game-service";
import { WsBroadcast } from "./ws-broadcast";

type TestGameStatus = "waiting" | "planning" | "playing" | "paused" | "finished" | "round-ended";

const makeTestLayer = (
  initialPlayers: any[] = [],
  options: { readonly gameStatus?: TestGameStatus } = {},
) => {
  const players = [...initialPlayers];
  let gameCreated = false;
  const broadcasts: any[] = [];
  const gameStatus = options.gameStatus ?? "waiting";

  const MockPlayerService = Layer.sync(PlayerService, () => ({
    create: ({ userId, isAdmin }: any) => {
      const p = {
        userId,
        isAdmin,
        status: "not-ready" as const,
        displayName: userId,
      };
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
    get: () => Effect.succeed({ status: gameStatus, activeRound: null, activeRolePosition: null }),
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
    broadcastPerUser: () => Effect.void,
    send: () => Effect.void,
  }));

  const MockGameEngine = Layer.sync(GameEngine, () => ({
    setup: () =>
      Effect.succeed({
        game: { status: "waiting" as const, activeRound: null, activeRolePosition: null },
        events: [],
      }),
    handleAction: () =>
      Effect.succeed({
        game: { status: "waiting" as const, activeRound: null, activeRolePosition: null },
        events: [],
      }),
    getState: () =>
      Effect.succeed({ status: "waiting" as const, activeRound: null, activeRolePosition: null }),
  }));

  return {
    layer: Layer.mergeAll(MockPlayerService, MockGameService, MockBroadcast, MockGameEngine),
    players,
    broadcasts,
    isGameCreated: () => gameCreated,
  };
};

describe("WS Handler", () => {
  it("room owner connects as admin and creates game", () => {
    const { layer, broadcasts, isGameCreated } = makeTestLayer();

    return Effect.gen(function* () {
      const result = yield* handleConnect("user-1", "user-1");
      expect(result.userId).toBe("user-1");
      expect(result.isAdmin).toBe(true);
      expect(isGameCreated()).toBe(true);
      expect(broadcasts).toHaveLength(1);
      expect(broadcasts[0].entity).toBe("player");
      expect(broadcasts[0].action).toBe("insert");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("first non-owner creates game but is not admin", () => {
    const { layer, isGameCreated } = makeTestLayer();

    return Effect.gen(function* () {
      const result = yield* handleConnect("guest-1", "owner-1");
      expect(result.userId).toBe("guest-1");
      expect(result.isAdmin).toBe(false);
      expect(isGameCreated()).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("room owner connects as admin after a guest", () => {
    const { layer, broadcasts } = makeTestLayer([
      { userId: "guest-1", isAdmin: false, status: "ready" },
    ]);

    return Effect.gen(function* () {
      const result = yield* handleConnect("owner-1", "owner-1");
      expect(result.userId).toBe("owner-1");
      expect(result.isAdmin).toBe(true);
      expect(broadcasts).toHaveLength(1);
      expect(broadcasts[0].action).toBe("insert");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("second player connects as non-admin", () => {
    const { layer, broadcasts } = makeTestLayer([
      { userId: "user-1", isAdmin: true, status: "ready" },
    ]);

    return Effect.gen(function* () {
      const result = yield* handleConnect("user-2", "user-1");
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
      const result = yield* handleConnect("user-1", "user-1");
      expect(result.status).toBe("not-ready");
      expect(broadcasts[0].action).toBe("insert");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("rejects first websocket player when room status is not joinable", () => {
    const { layer, players, broadcasts, isGameCreated } = makeTestLayer();

    return Effect.gen(function* () {
      const error = yield* handleConnect("guest-1", "owner-1", {
        roomStatus: "active",
        maxPlayers: 4,
      }).pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect((error as any).code).toBe("CONNECTION_NOT_ALLOWED");
      expect(players).toHaveLength(0);
      expect(broadcasts).toHaveLength(0);
      expect(isGameCreated()).toBe(false);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("rejects new websocket players when active players are at capacity", () => {
    const { layer, players, broadcasts } = makeTestLayer([
      { userId: "user-1", isAdmin: true, status: "ready" },
      { userId: "user-2", isAdmin: false, status: "not-ready" },
    ]);

    return Effect.gen(function* () {
      const error = yield* handleConnect("user-3", "user-1", {
        roomStatus: "open",
        maxPlayers: 2,
      }).pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect((error as any).code).toBe("ROOM_FULL");
      expect(players.map((p) => p.userId)).toEqual(["user-1", "user-2"]);
      expect(broadcasts).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("reserves an owner slot when checking guest admission", () => {
    const { layer } = makeTestLayer([{ userId: "guest-1", isAdmin: false, status: "ready" }]);

    return Effect.gen(function* () {
      const admission = yield* getRoomAdmission({
        roomStatus: "open",
        maxPlayers: 2,
        roomOwnerId: "owner-1",
      });

      expect(admission.allowed).toBe(false);
      expect(admission.code).toBe("ROOM_FULL");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("allows the room owner to join as admin when guests filled capacity first", () => {
    const { layer, players, broadcasts } = makeTestLayer([
      { userId: "guest-1", isAdmin: false, status: "ready" },
      { userId: "guest-2", isAdmin: false, status: "ready" },
    ]);

    return Effect.gen(function* () {
      const result = yield* handleConnect("owner-1", "owner-1", {
        roomStatus: "open",
        maxPlayers: 2,
      });

      expect(result.userId).toBe("owner-1");
      expect(result.isAdmin).toBe(true);
      expect(players.map((p) => p.userId)).toEqual(["guest-1", "guest-2", "owner-1"]);
      expect(broadcasts[0].data.userId).toBe("owner-1");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("rejects disconnected non-owner reconnect when their slot was backfilled", () => {
    const { layer, players, broadcasts } = makeTestLayer([
      { userId: "owner-1", isAdmin: true, status: "ready" },
      { userId: "guest-old", isAdmin: false, status: "disconnected" },
      { userId: "guest-new", isAdmin: false, status: "ready" },
    ]);

    return Effect.gen(function* () {
      const error = yield* handleConnect("guest-old", "owner-1", {
        roomStatus: "open",
        maxPlayers: 2,
      }).pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect((error as any).code).toBe("ROOM_FULL");
      expect(players.find((p) => p.userId === "guest-old")?.status).toBe("disconnected");
      expect(broadcasts).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("allows active duplicate reconnects without applying capacity as a new slot", () => {
    const { layer, players, broadcasts } = makeTestLayer([
      { userId: "owner-1", isAdmin: true, status: "ready" },
      { userId: "guest-1", isAdmin: false, status: "ready" },
    ]);

    return Effect.gen(function* () {
      const result = yield* handleConnect("guest-1", "owner-1", {
        roomStatus: "open",
        maxPlayers: 2,
      });

      expect(result.userId).toBe("guest-1");
      expect(result.status).toBe("not-ready");
      expect(players).toHaveLength(2);
      expect(broadcasts[0].data.userId).toBe("guest-1");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("rejects new websocket players once the game is no longer waiting", () => {
    const { layer, players, broadcasts } = makeTestLayer(
      [{ userId: "user-1", isAdmin: true, status: "ready" }],
      { gameStatus: "playing" },
    );

    return Effect.gen(function* () {
      const error = yield* handleConnect("user-2", "user-1", {
        roomStatus: "open",
        maxPlayers: 4,
      }).pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect((error as any).code).toBe("CONNECTION_NOT_ALLOWED");
      expect(players).toHaveLength(1);
      expect(broadcasts).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("allows existing players to reconnect even when the room is no longer joinable", () => {
    const { layer, broadcasts } = makeTestLayer([
      { userId: "user-1", isAdmin: true, status: "disconnected" },
    ]);

    return Effect.gen(function* () {
      const result = yield* handleConnect("user-1", "user-1", {
        roomStatus: "active",
        maxPlayers: 1,
      });

      expect(result.status).toBe("not-ready");
      expect(broadcasts[0].action).toBe("insert");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("authorizes state reads for the room owner without a player row", () => {
    const { layer } = makeTestLayer();

    return Effect.gen(function* () {
      const result = yield* authorizeStateAccess("owner-1", "owner-1");
      expect(result).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("authorizes state reads for current players", () => {
    const { layer } = makeTestLayer([{ userId: "user-2", isAdmin: false, status: "ready" }]);

    return Effect.gen(function* () {
      const result = yield* authorizeStateAccess("user-2", "owner-1");
      expect(result).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("rejects state reads from authenticated non-members", () => {
    const { layer } = makeTestLayer([{ userId: "ghost", isAdmin: false, status: "disconnected" }]);

    return Effect.gen(function* () {
      const error = yield* authorizeStateAccess("ghost", "owner-1").pipe(Effect.flip);
      expect(error._tag).toBe("GameError");
      expect((error as any).code).toBe("UNAUTHORIZED");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("rejects admin actions from non-owner even if stale player state says admin", () => {
    const { layer } = makeTestLayer([{ userId: "guest-1", isAdmin: true, status: "ready" }]);

    return Effect.gen(function* () {
      const result = yield* handleWsMessage(
        "guest-1",
        JSON.stringify({ type: "action", action: "start", payload: {} }),
        "owner-1",
      );
      expect(result).toEqual({
        type: "error",
        code: "UNAUTHORIZED",
        message: "Only the admin can perform this action",
        action: "start",
      });
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("disconnect sets player to disconnected", () => {
    const { layer, players, broadcasts } = makeTestLayer([
      { userId: "user-1", isAdmin: true, status: "ready" },
    ]);

    return Effect.gen(function* () {
      yield* handleDisconnect("user-1");
      expect(players[0].status).toBe("disconnected");
      expect(broadcasts[0].action).toBe("delete");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("does not disconnect a user when an older socket closes after a newer socket is open", () => {
    expect(
      shouldMarkPlayerDisconnected({
        userId: "user-1",
        closingConnectionId: "old",
        openConnections: [{ userId: "user-1", connectionId: "new" }],
      }),
    ).toBe(false);

    expect(
      shouldMarkPlayerDisconnected({
        userId: "user-1",
        closingConnectionId: "new",
        openConnections: [],
      }),
    ).toBe(true);
  });

  describe("guest display names are broadcast to every client (bug #2)", () => {
    const makeLayerWithNameLookup = (
      names: Record<string, string>,
      initialRows: Array<{ userId: string; isAdmin: boolean; status: string }> = [],
    ) => {
      const rows = [...initialRows];
      const broadcasts: any[] = [];

      const MockPlayerRepository = Layer.sync(PlayerRepository, () => ({
        insert: (args: any) => {
          const row = { ...args };
          rows.push(row);
          return Effect.succeed(row as any);
        },
        findAll: () => Effect.succeed([...rows] as any),
        findByUserId: (userId: string) =>
          Effect.succeed(rows.find((row) => row.userId === userId) as any),
        updateStatus: (userId: string, status: any) => {
          const idx = rows.findIndex((row) => row.userId === userId);
          if (idx >= 0) rows[idx] = { ...rows[idx], status };
          return Effect.succeed(rows[idx] as any);
        },
        remove: () => Effect.succeed(undefined as void),
      }));

      const MockUserNameLookup = Layer.succeed(UserNameLookup, {
        getName: (userId: string) => Effect.succeed(names[userId] ?? userId),
        getNames: (userIds: ReadonlyArray<string>) =>
          Effect.succeed(
            new Map(userIds.map((id) => [id, names[id] ?? id] as const)) as ReadonlyMap<
              string,
              string
            >,
          ),
      });

      const MockGameService = Layer.sync(GameService, () => ({
        create: () =>
          Effect.succeed({
            status: "waiting" as const,
            activeRound: null,
            activeRolePosition: null,
          }),
        get: () =>
          Effect.succeed({
            status: "waiting" as const,
            activeRound: null,
            activeRolePosition: null,
          }),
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
        broadcastPerUser: () => Effect.void,
        send: () => Effect.void,
      }));

      const playerServiceLayer = PlayerServiceLive.pipe(
        Layer.provide(Layer.mergeAll(MockPlayerRepository, MockUserNameLookup)),
      );

      return {
        layer: Layer.mergeAll(playerServiceLayer, MockGameService, MockBroadcast),
        broadcasts,
        rows,
      };
    };

    it("broadcasts insert with guest stage name for joining guest", async () => {
      const { layer, broadcasts } = makeLayerWithNameLookup({
        "guest-alice-id": "Alice",
        "host-id": "Quiz Host",
      });

      await Effect.gen(function* () {
        yield* handleConnect("guest-alice-id", "host-id");
      }).pipe(Effect.provide(layer), Effect.runPromise);

      expect(broadcasts).toHaveLength(1);
      expect(broadcasts[0]).toEqual({
        type: "sync",
        entity: "player",
        action: "insert",
        data: {
          userId: "guest-alice-id",
          isAdmin: false,
          status: "not-ready",
          displayName: "Alice",
        },
      });
    });

    it("broadcasts insert with display name when player reconnects", async () => {
      const { layer, broadcasts } = makeLayerWithNameLookup({ "guest-bob-id": "Bob" }, [
        { userId: "guest-bob-id", isAdmin: false, status: "ready" },
      ]);

      await Effect.gen(function* () {
        yield* handleConnect("guest-bob-id", "host-id");
      }).pipe(Effect.provide(layer), Effect.runPromise);

      expect(broadcasts[0].action).toBe("insert");
      expect(broadcasts[0].data.displayName).toBe("Bob");
    });

    it("broadcasts disconnect with display name", async () => {
      const { layer, broadcasts } = makeLayerWithNameLookup({ "guest-charlie-id": "Charlie" }, [
        { userId: "guest-charlie-id", isAdmin: false, status: "ready" },
      ]);

      await Effect.gen(function* () {
        yield* handleDisconnect("guest-charlie-id");
      }).pipe(Effect.provide(layer), Effect.runPromise);

      expect(broadcasts[0].data.displayName).toBe("Charlie");
    });
  });
});
