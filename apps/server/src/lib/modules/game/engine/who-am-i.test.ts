import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameEngine } from "@partyround/schema";
import { WhoAmIEngineLive } from "./who-am-i";
import { GameServiceLive } from "../game-service";
import { GameRepository } from "../game-repository";
import { PlayerServiceLive } from "../player-service";
import { PlayerRepository } from "../player-repository";
import { RoleRepository } from "../role-repository";
import { WsBroadcast } from "../ws-broadcast";
import { UserNameLookup } from "../../user/user-service";

const MockUserNameLookup = Layer.succeed(UserNameLookup, {
  getName: (userId: string) => Effect.succeed(userId),
  getNames: (userIds: ReadonlyArray<string>) =>
    Effect.succeed(new Map(userIds.map((id) => [id, id] as const)) as ReadonlyMap<string, string>),
});

const makeTestLayer = (options?: { players?: any[]; initialGame?: any }) => {
  const broadcasts: any[] = [];
  const roles: any[] = [];
  let gameRow = options?.initialGame ?? {
    id: 1,
    status: "waiting",
    activeRound: null,
    activeRolePosition: null,
  };

  const players = options?.players ?? [
    { userId: "u1", isAdmin: true, status: "ready" as const },
    { userId: "u2", isAdmin: false, status: "ready" as const },
  ];

  const MockGameRepo = Layer.sync(GameRepository, () => ({
    insert: () => Effect.succeed(gameRow),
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
    insert: (args: any) => Effect.succeed(args),
    findAll: () => Effect.succeed(players),
    findByUserId: () => Effect.succeed(undefined),
    updateStatus: (userId: string, status: "not-ready" | "ready" | "disconnected") =>
      Effect.succeed({ userId, isAdmin: false, status }),
    remove: () => Effect.succeed(undefined as void),
  }));

  const MockRoleRepo = Layer.sync(RoleRepository, () => ({
    create: (args: any) => {
      const role = { ...args, name: null, isGuessed: false };
      roles.push(role);
      return Effect.succeed(role);
    },
    getAllByRound: (round: number) => Effect.succeed(roles.filter((r) => r.round === round)),
    getUnguessedByRound: (round: number) =>
      Effect.succeed(roles.filter((r) => r.round === round && !r.isGuessed)),
    getByUserAndRound: (userId: string, round: number) =>
      Effect.succeed(roles.find((r) => r.createdTo === userId && r.round === round)),
    updateName: (userId: string, name: string) => {
      const role = roles.find((r) => r.createdBy === userId && !r.name);
      if (role) role.name = name;
      return Effect.succeed(role);
    },
    markAsGuessed: (userId: string, round: number) => {
      const role = roles.find((r) => r.createdTo === userId && r.round === round);
      if (role) role.isGuessed = true;
      return Effect.succeed(role);
    },
  }));

  const MockBroadcast = Layer.sync(WsBroadcast, () => ({
    broadcast: (msg: any) => {
      broadcasts.push(msg);
      return Effect.void;
    },
    send: () => Effect.void,
  }));

  const layer = WhoAmIEngineLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        GameServiceLive.pipe(Layer.provide(MockGameRepo)),
        PlayerServiceLive.pipe(Layer.provide(Layer.mergeAll(MockPlayerRepo, MockUserNameLookup))),
        MockRoleRepo,
        MockBroadcast,
      ),
    ),
  );

  return { layer, broadcasts, roles };
};

describe("Who Am I Engine", () => {
  it("setup creates roles for all players", () => {
    const { layer, roles, broadcasts } = makeTestLayer();

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.setup([
        { userId: "u1", isAdmin: true, status: "ready", displayName: "u1" },
        { userId: "u2", isAdmin: false, status: "ready", displayName: "u2" },
      ]);
      expect(result.game.status).toBe("planning");
      expect(result.game.activeRound).toBe(1);
      expect(roles).toHaveLength(2);
      expect(broadcasts.length).toBeGreaterThan(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("handleAction ready updates player status", () => {
    const { layer } = makeTestLayer();

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.handleAction({ action: "ready", payload: {}, userId: "u1" });
      expect(result.events.length).toBeGreaterThan(0);
      expect(result.events[0].entity).toBe("player");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("starts guessing from the first role after all role names are set", () => {
    const { layer, roles } = makeTestLayer();

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.setup([
        { userId: "u1", isAdmin: true, status: "ready", displayName: "u1" },
        { userId: "u2", isAdmin: false, status: "ready", displayName: "u2" },
      ]);

      let lastResult;
      for (const role of roles) {
        lastResult = yield* engine.handleAction({
          action: "setup-role-name",
          payload: { name: `Role for ${role.createdTo}` },
          userId: role.createdBy,
        });
      }

      expect(lastResult!.game.status).toBe("playing");
      expect(lastResult!.game.activeRolePosition).toBe(0);

      const firstTurnRole = roles.find((role) => role.position === 0)!;
      const guessResult = yield* engine.handleAction({
        action: "guess-role",
        payload: { guess: firstTurnRole.name },
        userId: firstTurnRole.createdTo,
      });

      expect(firstTurnRole.isGuessed).toBe(true);
      expect(guessResult.events[0]).toMatchObject({
        entity: "role",
        action: "update",
        data: firstTurnRole,
      });
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("handleAction start fails with not enough players", () => {
    const { layer } = makeTestLayer({
      players: [{ userId: "u1", isAdmin: true, status: "ready" as const }],
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({ action: "start", payload: {}, userId: "u1" })
        .pipe(Effect.flip);
      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("NOT_ENOUGH_PLAYERS");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});
