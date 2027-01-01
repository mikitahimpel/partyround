import { Effect, Layer, Schema } from "effect";
import {
  type RoomChanges,
  type RoomCreate,
  RoomNotFoundError,
  RoomService,
  SessionService,
} from "@partyround/server-room-contract";
import { type Room, RoomPlan, type RoomSession } from "@partyround/schema";
import { RoomRepository } from "./room-repository";
import { startOfMode } from "./session-service";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_CODE_LENGTH = 6;

const encodePlan = Schema.encodeSync(RoomPlan);

const randomRoomCodeCharacter = (): string =>
  ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)]!;

const generateRoomCode = (): string =>
  Array.from({ length: ROOM_CODE_LENGTH }, randomRoomCodeCharacter).join("");

const toRepositoryUpdate = (changes: RoomChanges) => ({
  ...(changes.name !== undefined && { name: changes.name }),
  ...(changes.status !== undefined && { status: changes.status }),
  ...(changes.settings !== undefined && {
    settings: JSON.parse(JSON.stringify(changes.settings)),
  }),
  ...(changes.mode !== undefined && { mode: changes.mode }),
  ...(changes.plan !== undefined && { plan: encodePlan(changes.plan) }),
});

// The game night's position, when a change moves the room to another of its games.
const nightIndexOf = (changes: RoomChanges) =>
  changes.plan?._tag === "Playing" ? changes.plan.index : undefined;

// A change moved the room on to another game: a new mode, or another game of its night (which
// may be the same game with another pack). A session opened before the night began is the
// night's first game.
const isNextGame = (session: RoomSession, room: Room, changes: RoomChanges) => {
  const nightIndex = nightIndexOf(changes);
  if (nightIndex !== undefined && nightIndex !== (session.nightIndex ?? 0)) return true;
  return session.gameId !== room.mode;
};

const touchesSession = (changes: RoomChanges) =>
  changes.mode !== undefined || changes.plan !== undefined || changes.settings?.pack !== undefined;

export const RoomServiceLive = Layer.effect(
  RoomService,
  Effect.gen(function* () {
    const repository = yield* RoomRepository;
    const sessions = yield* SessionService;

    const sessionAfter = Effect.fn("RoomService.sessionAfter")(function* (
      room: Room,
      changes: RoomChanges,
    ) {
      const session = yield* sessions.current(room);
      if (!isNextGame(session, room, changes)) return session;
      const nightIndex = nightIndexOf(changes);
      const start = { gameId: room.mode, ...(nightIndex === undefined ? {} : { nightIndex }) };
      return yield* sessions.start(room, start);
    });

    // The room's sessions follow the changes made through the room: the game it moves to and
    // the pack it loads.
    const followSession = Effect.fn("RoomService.followSession")(function* (
      room: Room,
      changes: RoomChanges,
    ) {
      if (!touchesSession(changes)) return;
      const session = yield* sessionAfter(room, changes);
      const pack = changes.settings?.pack;
      if (pack === undefined || pack.packId === session.packId) return;
      yield* sessions.loadPack(room, { pack });
    });

    const create = Effect.fn("RoomService.create")(function* (room: RoomCreate) {
      const now = new Date();
      const created = yield* repository.insert({
        id: crypto.randomUUID(),
        code: generateRoomCode(),
        name: room.name,
        mode: room.mode,
        status: "created",
        maxPlayers: room.settings.maxPlayers,
        createdBy: room.createdBy,
        coverImageUrl: null,
        settings: room.settings,
        createdAt: now,
        updatedAt: now,
      });
      yield* sessions.start(created, startOfMode(created));
      return created;
    });

    const getByCode = Effect.fn("RoomService.getByCode")(function* (code: string) {
      const room = yield* repository.findByCode(code);
      if (!room) return yield* new RoomNotFoundError({ code });
      return room;
    });

    const listByUser = Effect.fn("RoomService.listByUser")(function* (userId: string) {
      return yield* repository.findByCreatedBy(userId);
    });

    const update = Effect.fn("RoomService.update")(function* (code: string, changes: RoomChanges) {
      const room = yield* repository.update(code, toRepositoryUpdate(changes));
      if (!room) return yield* new RoomNotFoundError({ code });
      yield* followSession(room, changes);
      return room;
    });

    return RoomService.of({ create, getByCode, listByUser, update });
  }),
);
