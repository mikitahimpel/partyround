import { describe, expect, it } from "vitest";
import { Effect, Layer } from "effect";
import { Database, user } from "@partyround/server-db";
import { memoryDatabase } from "@partyround/server-db/testing";
import { builtInPacks } from "@partyround/games";
import { RoomPlan, type NightPlan, type RoomPack } from "@partyround/schema";
import { RoomService, SessionService } from "@partyround/server-room-contract";
import { owner } from "@partyround/server-room-contract/testing";
import { RoomRepository } from "./room-repository";
import { RoomServiceLive } from "./room-service";
import { SessionRepository } from "./session-repository";
import { SessionServiceLive } from "./session-service";
import { QueueRepository } from "./queue-repository";
import { QueueServiceLive } from "./queue-service";
import { QueueService } from "@partyround/server-room-contract";

const AT = 1_000;

const quizPack: RoomPack = { packId: "pack-quiz", title: "Capitals", count: 10, unit: "questions" };
const rolesPack: RoomPack = { packId: "pack-roles", title: "Films", count: 12, unit: "roles" };

const night: NightPlan = {
  gameNightId: "night-1",
  title: "Friday",
  games: [
    { gameId: "quiz", packId: quizPack.packId, packTitle: quizPack.title },
    { gameId: "who-am-i", packId: rolesPack.packId, packTitle: rolesPack.title },
    { gameId: "quiz", packId: "pack-quiz-2", packTitle: "Rivers" },
  ],
};

const playing = (index: number) => RoomPlan.cases.Playing.make({ night, index });

// Each test gets its own database with the room's owner in it.
const services = () => {
  const database = memoryDatabase();
  const repositories = Layer.mergeAll(
    RoomRepository.layer,
    SessionRepository.layer,
    QueueRepository.layer,
  );
  const sessions = Layer.mergeAll(SessionServiceLive, QueueServiceLive).pipe(
    Layer.provide(repositories),
  );
  return RoomServiceLive.pipe(
    Layer.provideMerge(sessions),
    Layer.provideMerge(repositories),
    Layer.provideMerge(database),
  );
};

const storeOwner = Effect.gen(function* () {
  const database = yield* Database;
  const now = new Date(AT);
  yield* database.use((db) =>
    db.insert(user).values({ id: owner.id, name: "Owner", createdAt: now, updatedAt: now }),
  );
});

const run = <A, E>(
  effect: Effect.Effect<
    A,
    E,
    RoomService | SessionService | QueueService | RoomRepository | Database
  >,
) => Effect.runPromise(Effect.provide(Effect.andThen(storeOwner, effect), services()));

const createQuizRoom = Effect.gen(function* () {
  const rooms = yield* RoomService;
  return yield* rooms.create({
    name: "Friday",
    mode: "quiz",
    settings: { maxPlayers: 8 },
    createdBy: owner.id,
  });
});

const summary = (session: { gameId: string; position: number; nightIndex?: number }) => ({
  gameId: session.gameId,
  position: session.position,
  nightIndex: session.nightIndex,
});

describe("room sessions", () => {
  it("opens a room's first session for the game it was made for", () =>
    run(
      Effect.gen(function* () {
        const sessions = yield* SessionService;
        const room = yield* createQuizRoom;
        const current = yield* sessions.current(room);
        expect(current).toMatchObject({ roomId: room.id, position: 0, gameId: "quiz" });
        expect(current.endedAt).toBeUndefined();
      }),
    ));

  it("keeps a game night's games as sessions, each with its pack and its place", () =>
    run(
      Effect.gen(function* () {
        const rooms = yield* RoomService;
        const sessions = yield* SessionService;
        const created = yield* rooms.create({
          name: "Friday",
          mode: "quiz",
          settings: { maxPlayers: 8 },
          createdBy: owner.id,
          nightIndex: 0,
        });
        const room = yield* rooms.update(created.code, { plan: playing(0) });
        yield* sessions.loadPack(room, { pack: quizPack });
        yield* sessions.start(room, {
          gameId: "who-am-i",
          pack: { pack: rolesPack },
          nightIndex: 1,
        });
        // The night's third game is a quiz again, with another pack: still a game of its own.
        yield* sessions.start(room, { gameId: "quiz", nightIndex: 2 });

        const history = yield* sessions.history(room);
        expect(history.map(summary)).toEqual([
          { gameId: "quiz", position: 0, nightIndex: 0 },
          { gameId: "who-am-i", position: 1, nightIndex: 1 },
          { gameId: "quiz", position: 2, nightIndex: 2 },
        ]);
        expect(history.map((session) => session.packId)).toEqual([
          quizPack.packId,
          rolesPack.packId,
          undefined,
        ]);
        expect(history.map((session) => session.endedAt === undefined)).toEqual([
          false,
          false,
          true,
        ]);
        expect((yield* rooms.getByCode(room.code)).mode).toBe("quiz");
      }),
    ));

  it("moves the room's mode with the session it starts, so a reloaded room finds the game", () =>
    run(
      Effect.gen(function* () {
        const rooms = yield* RoomService;
        const sessions = yield* SessionService;
        const room = yield* createQuizRoom;
        yield* sessions.start(room, { gameId: "board", pack: { pack: quizPack } });
        const reloaded = yield* rooms.getByCode(room.code);
        expect(reloaded.mode).toBe("board");
        expect(yield* sessions.current(reloaded)).toMatchObject({
          gameId: "board",
          position: 1,
          pack: quizPack,
        });
      }),
    ));

  it("ends the current session and keeps it current until the next one starts", () =>
    run(
      Effect.gen(function* () {
        const sessions = yield* SessionService;
        const room = yield* createQuizRoom;
        const ended = yield* sessions.end(room);
        expect(ended.endedAt).toBeDefined();
        expect((yield* sessions.current(room)).id).toBe(ended.id);
      }),
    ));

  it("gives a room made before sessions one for the game and pack it plays", () =>
    run(
      Effect.gen(function* () {
        const repository = yield* RoomRepository;
        const sessions = yield* SessionService;
        const now = new Date(AT);
        const room = yield* repository.insert({
          id: "old-room",
          code: "OLD123",
          name: "Old",
          mode: "who-am-i",
          status: "open",
          maxPlayers: 8,
          createdBy: owner.id,
          coverImageUrl: null,
          settings: { maxPlayers: 8, pack: rolesPack },
          createdAt: now,
          updatedAt: now,
        });
        const current = yield* sessions.current(room);
        expect(current).toMatchObject({ gameId: "who-am-i", position: 0, pack: rolesPack });
        expect((yield* sessions.current(room)).id).toBe(current.id);
      }),
    ));

  it("makes a room with no game until the host picks its first one", () =>
    run(
      Effect.gen(function* () {
        const rooms = yield* RoomService;
        const sessions = yield* SessionService;
        const created = yield* rooms.create({
          name: "Friday",
          settings: { maxPlayers: 8 },
          createdBy: owner.id,
        });
        expect(created.currentSession).toBeUndefined();
        expect(created.gamesPlayed).toBe(0);
        const loaded = yield* rooms.getByCode(created.code);
        expect(loaded.currentSession).toBeUndefined();
        yield* sessions.start(loaded, { gameId: "board" });
        const picked = yield* rooms.getByCode(created.code);
        expect(picked).toMatchObject({ mode: "board", currentSession: { gameId: "board" } });
      }),
    ));

  it("counts the games a room finished and keeps each one's scores", () =>
    run(
      Effect.gen(function* () {
        const rooms = yield* RoomService;
        const sessions = yield* SessionService;
        const room = yield* createQuizRoom;
        const scores = [{ playerId: owner.id, name: "Owner", points: 3 }];
        yield* sessions.recordScores(room, scores);
        yield* sessions.start(room, { gameId: "who-am-i" });
        const [listed] = yield* rooms.listByUser(owner.id);
        expect(listed).toMatchObject({
          gamesPlayed: 1,
          currentSession: { gameId: "who-am-i", position: 1 },
        });
        const history = yield* sessions.history(room);
        expect(history.map((session) => session.scores)).toEqual([scores, undefined]);
      }),
    ));

  it("keeps a room's queue in the order the host sets and reads it with the room", () =>
    run(
      Effect.gen(function* () {
        const rooms = yield* RoomService;
        const queue = yield* QueueService;
        const room = yield* createQuizRoom;
        const board = yield* queue.add(room, { gameId: "board" });
        const roles = yield* queue.add(room, { gameId: "who-am-i" });
        yield* queue.reorder(room, [roles.id]);
        const loaded = yield* rooms.getByCode(room.code);
        expect(loaded.queue?.map((game) => game.gameId)).toEqual(["who-am-i", "board"]);
        const next = yield* queue.takeNext(room);
        expect(next?.id).toBe(roles.id);
        yield* queue.remove(room, board.id);
        expect(yield* queue.list(room)).toEqual([]);
      }),
    ));

  it("names a queued built-in pack by its title, as a saved one", () =>
    run(
      Effect.gen(function* () {
        const queue = yield* QueueService;
        const room = yield* createQuizRoom;
        const builtIn = builtInPacks.find((pack) => pack.gameId === "quiz")!;
        yield* queue.add(room, { gameId: "quiz", packId: builtIn.id });
        const [queued] = yield* queue.list(room);
        expect(queued?.packTitle).toBe(builtIn.title);
      }),
    ));
});
