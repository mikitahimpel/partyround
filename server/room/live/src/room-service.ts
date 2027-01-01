import { Effect, Layer, Schema } from "effect";
import {
  type RoomChanges,
  type RoomCreate,
  RoomNotFoundError,
  RoomService,
  SessionService,
} from "@partyround/server-room-contract";
import { RoomPlan } from "@partyround/schema";
import { RoomRepository } from "./room-repository";
import { startOfMode } from "./session-service";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_CODE_LENGTH = 6;
// A room made without a game still names one in `mode` for clients that know only games; it has
// no session until the host picks its first game.
const PLACEHOLDER_MODE = "quiz";

const encodePlan = Schema.encodeSync(RoomPlan);

const randomRoomCodeCharacter = (): string =>
  ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)]!;

const generateRoomCode = (): string =>
  Array.from({ length: ROOM_CODE_LENGTH }, randomRoomCodeCharacter).join("");

// The room's game is not changed here: a session starts it (`SessionService.start`).
const toRepositoryUpdate = (changes: RoomChanges) => ({
  ...(changes.name !== undefined && { name: changes.name }),
  ...(changes.status !== undefined && { status: changes.status }),
  ...(changes.settings !== undefined && {
    settings: JSON.parse(JSON.stringify(changes.settings)),
  }),
  ...(changes.plan !== undefined && { plan: encodePlan(changes.plan) }),
});

export const RoomServiceLive = Layer.effect(
  RoomService,
  Effect.gen(function* () {
    const repository = yield* RoomRepository;
    const sessions = yield* SessionService;

    const getByCode = Effect.fn("RoomService.getByCode")(function* (code: string) {
      const room = yield* repository.findByCode(code);
      if (!room) return yield* new RoomNotFoundError({ code });
      return room;
    });

    // A room is made for its first game, or for none yet.
    const create = Effect.fn("RoomService.create")(function* (room: RoomCreate) {
      const now = new Date();
      const created = yield* repository.insert({
        id: crypto.randomUUID(),
        code: generateRoomCode(),
        name: room.name,
        mode: room.mode ?? PLACEHOLDER_MODE,
        status: "created",
        maxPlayers: room.settings.maxPlayers,
        createdBy: room.createdBy,
        coverImageUrl: null,
        settings: room.settings,
        createdAt: now,
        updatedAt: now,
      });
      if (room.mode === undefined) return { ...created, gamesPlayed: 0 };
      const nightIndex = room.nightIndex;
      const first = startOfMode(created);
      yield* sessions.start(created, nightIndex === undefined ? first : { ...first, nightIndex });
      return (yield* repository.findByCode(created.code)) ?? created;
    });

    const listByUser = Effect.fn("RoomService.listByUser")(function* (userId: string) {
      return yield* repository.findByCreatedBy(userId);
    });

    const update = Effect.fn("RoomService.update")(function* (code: string, changes: RoomChanges) {
      const room = yield* repository.update(code, toRepositoryUpdate(changes));
      if (!room) return yield* new RoomNotFoundError({ code });
      return room;
    });

    return RoomService.of({ create, getByCode, listByUser, update });
  }),
);
