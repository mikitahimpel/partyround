import { Context, Effect, Layer, Schema } from "effect";
import { RoomPlan, type Room, type GameModeId, type RoomSettings } from "@partyround/schema";
import { RoomNotFoundError } from "./room-errors";
import { RoomRepository } from "./room-repository";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_CODE_LENGTH = 6;

export type RoomCreate = {
  readonly name: string;
  readonly mode: GameModeId;
  readonly settings: RoomSettings;
  readonly createdBy: string;
};

export type RoomChanges = {
  readonly name?: string;
  readonly status?: Room["status"];
  readonly settings?: RoomSettings;
  readonly mode?: GameModeId;
  readonly plan?: RoomPlan;
};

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

export class RoomService extends Context.Service<RoomService>()("RoomService", {
  make: Effect.gen(function* () {
    const repository = yield* RoomRepository;

    const create = Effect.fn("RoomService.create")(function* (room: RoomCreate) {
      const now = new Date();
      return yield* repository.insert({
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
      return room;
    });

    return { create, getByCode, listByUser, update };
  }),
}) {
  static readonly layer = Layer.effect(RoomService, RoomService.make);
}
