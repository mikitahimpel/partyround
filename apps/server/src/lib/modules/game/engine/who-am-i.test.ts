import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameEngine } from "@party-games/server-core";
import { WhoAmIEngineLive } from "./who-am-i";
import { GameService, GameServiceLive } from "../game-service";
import { GameRepository } from "../game-repository";
import { PlayerService, PlayerServiceLive } from "../player-service";
import { PlayerRepository } from "../player-repository";
import { RoleRepository } from "../role-repository";
import { WsBroadcast } from "../ws-broadcast";

const broadcasts: any[] = [];
let gameRow: any = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
const roles: any[] = [];

const MockGameRepo = Layer.succeed(GameRepository, {
  insert: () => Effect.succeed(gameRow),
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

const twoPlayers = [
  { userId: "u1", isAdmin: true, status: "ready" as const },
  { userId: "u2", isAdmin: false, status: "ready" as const },
];

const MockPlayerRepo = Layer.succeed(PlayerRepository, {
  insert: (args) => Effect.succeed(args),
  findAll: () => Effect.succeed(twoPlayers),
  findByUserId: () => Effect.succeed(undefined),
  updateStatus: (userId, status) => Effect.succeed({ userId, isAdmin: false, status }),
  remove: () => Effect.succeed(undefined as void),
});

const MockRoleRepo = Layer.succeed(RoleRepository, {
  create: (args) => {
    const role = { ...args, name: null, isGuessed: false };
    roles.push(role);
    return Effect.succeed(role);
  },
  getAllByRound: (round) => Effect.succeed(roles.filter((r) => r.round === round)),
  getUnguessedByRound: (round) =>
    Effect.succeed(roles.filter((r) => r.round === round && !r.isGuessed)),
  getByUserAndRound: (userId, round) =>
    Effect.succeed(roles.find((r) => r.createdTo === userId && r.round === round)),
  updateName: (userId, name) => {
    const role = roles.find((r) => r.createdBy === userId && !r.name);
    if (role) role.name = name;
    return Effect.succeed(role);
  },
  markAsGuessed: (userId, round) => {
    const role = roles.find((r) => r.createdTo === userId && r.round === round);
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

const makeTestLayer = (playerRepo = MockPlayerRepo) =>
  WhoAmIEngineLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        GameServiceLive.pipe(Layer.provide(MockGameRepo)),
        PlayerServiceLive.pipe(Layer.provide(playerRepo)),
        MockRoleRepo,
        MockBroadcast,
      ),
    ),
  );

describe("Who Am I Engine", () => {
  test("setup creates roles for all players", async () => {
    gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
    roles.length = 0;
    broadcasts.length = 0;

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.setup([
          { userId: "u1", isAdmin: true, status: "ready" },
          { userId: "u2", isAdmin: false, status: "ready" },
        ]);
      }).pipe(Effect.provide(makeTestLayer())),
    );

    expect(result.game.status).toBe("planning");
    expect(result.game.activeRound).toBe(1);
    expect(roles).toHaveLength(2);
    expect(broadcasts.length).toBeGreaterThan(0);
  });

  test("handleAction ready updates player status", async () => {
    gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
    broadcasts.length = 0;

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.handleAction({ action: "ready", payload: {}, userId: "u1" });
      }).pipe(Effect.provide(makeTestLayer())),
    );

    expect(result.events.length).toBeGreaterThan(0);
    expect(result.events[0].entity).toBe("player");
  });

  test("handleAction start fails with not enough players", async () => {
    const SinglePlayerRepo = Layer.succeed(PlayerRepository, {
      insert: (args) => Effect.succeed(args),
      findAll: () => Effect.succeed([{ userId: "u1", isAdmin: true, status: "ready" as const }]),
      findByUserId: () => Effect.succeed(undefined),
      updateStatus: (userId, status) => Effect.succeed({ userId, isAdmin: true, status }),
      remove: () => Effect.succeed(undefined as void),
    });

    const error = await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.handleAction({ action: "start", payload: {}, userId: "u1" });
      }).pipe(Effect.provide(makeTestLayer(SinglePlayerRepo)), Effect.flip),
    );

    expect(error._tag).toBe("GameError");
    expect(error.code).toBe("NOT_ENOUGH_PLAYERS");
  });
});
