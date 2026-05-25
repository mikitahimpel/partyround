import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import {
  GameRepository,
  GameServiceLive,
  PlayerRepository,
  PlayerServiceLive,
  RoleRepository,
  WhoAmIEngineLive,
  WsBroadcast,
  handleConnect,
  handleWsMessage,
} from "..";
import { UserNameLookup } from "../../user/user-service";

const MockUserNameLookup = Layer.succeed(UserNameLookup, {
  getName: (userId: string) => Effect.succeed(userId),
  getNames: (userIds: ReadonlyArray<string>) =>
    Effect.succeed(new Map(userIds.map((id) => [id, id] as const)) as ReadonlyMap<string, string>),
});

const makeTestLayer = () => {
  let gameRow: any = undefined;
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
    findByUserId: (userId: string) => Effect.succeed(playerRows.find((p) => p.userId === userId)),
    updateStatus: (userId: string, status: string) => {
      const idx = playerRows.findIndex((p) => p.userId === userId);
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

const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });
const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });
const setupRoleNameMsg = (name: string) =>
  JSON.stringify({ type: "action", action: "setup-role-name", payload: { name } });
const guessRoleMsg = (guess: string) =>
  JSON.stringify({ type: "action", action: "guess-role", payload: { guess } });

describe("Who Am I flow: connect → start → name roles → guess → finish", () => {
  it("two players play one full round to round-ended", () => {
    const { layer, getGameRow, roleRows, broadcasts } = makeTestLayer();

    return Effect.gen(function* () {
      // Connect host + attendee
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");

      // Both ready
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);

      // Host starts — engine creates 2 roles (one for each player), game → planning
      yield* handleWsMessage("admin-1", startMsg);
      expect(getGameRow().status).toBe("planning");
      expect(roleRows).toHaveLength(2);

      // Each player names the role they were assigned to create.
      // Roles map createdBy → createdTo (i.e. admin-1 names player-2's role, or vice versa).
      yield* handleWsMessage("admin-1", setupRoleNameMsg("Sherlock Holmes"));
      yield* handleWsMessage("player-2", setupRoleNameMsg("Marie Curie"));

      // Once both roles are named, status flips to "playing"
      expect(getGameRow().status).toBe("playing");
      expect(roleRows.every((r) => r.name)).toBe(true);

      // The player whose role is at activeRolePosition guesses first.
      // Each player guesses their own assigned role name (createdTo === their userId).
      const findRoleForPlayer = (userId: string) =>
        roleRows.find((r) => r.createdTo === userId)!;

      // Drive the round to completion regardless of which player goes first.
      let safety = 5;
      while (getGameRow().status === "playing" && safety > 0) {
        const activePos = getGameRow().activeRolePosition;
        const currentRole = roleRows.find((r) => r.position === activePos);
        const guesserId = currentRole?.createdTo;
        if (!guesserId) break;
        yield* handleWsMessage(guesserId, guessRoleMsg(currentRole.name!));
        safety -= 1;
      }

      expect(getGameRow().status).toBe("round-ended");
      expect(roleRows.every((r) => r.isGuessed)).toBe(true);

      // Broadcasts include role inserts on start, role updates on naming + guessing, game updates
      const roleInserts = broadcasts.filter((b) => b.entity === "role" && b.action === "insert");
      const roleUpdates = broadcasts.filter((b) => b.entity === "role" && b.action === "update");
      expect(roleInserts).toHaveLength(2);
      expect(roleUpdates.length).toBeGreaterThanOrEqual(4); // 2 name updates + 2 guess updates
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("guessing wrong fails without advancing", () => {
    const { layer, getGameRow, roleRows } = makeTestLayer();

    return Effect.gen(function* () {
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);
      yield* handleWsMessage("admin-1", startMsg);
      yield* handleWsMessage("admin-1", setupRoleNameMsg("Einstein"));
      yield* handleWsMessage("player-2", setupRoleNameMsg("Curie"));

      // Identify whose turn it is and have them guess wrong
      const activePos = getGameRow().activeRolePosition;
      const currentRole = roleRows.find((r) => r.position === activePos)!;
      const guesserId = currentRole.createdTo;

      const result = (yield* handleWsMessage(guesserId, guessRoleMsg("Wrong Answer"))) as any;

      expect(result.type).toBe("error");
      expect(result.code).toBe("INCORRECT_GUESS");
      // Game still in playing, no role marked guessed
      expect(getGameRow().status).toBe("playing");
      expect(roleRows.every((r) => !r.isGuessed)).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("guessing out of turn fails", () => {
    const { layer, getGameRow, roleRows } = makeTestLayer();

    return Effect.gen(function* () {
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);
      yield* handleWsMessage("admin-1", startMsg);
      yield* handleWsMessage("admin-1", setupRoleNameMsg("Einstein"));
      yield* handleWsMessage("player-2", setupRoleNameMsg("Curie"));

      // Pick the player who is NOT at activeRolePosition and try to guess
      const activePos = getGameRow().activeRolePosition;
      const wrongRole = roleRows.find((r) => r.position !== activePos)!;
      const wrongPlayerId = wrongRole.createdTo;

      const result = (yield* handleWsMessage(
        wrongPlayerId,
        guessRoleMsg(wrongRole.name!),
      )) as any;

      expect(result.type).toBe("error");
      expect(result.code).toBe("ROLE_OUT_OF_TURN");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});
