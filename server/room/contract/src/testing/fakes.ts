import { Effect, Layer } from "effect";
import type { Room } from "@partyround/schema";
import { AiQuota } from "../ai-quota";
import { RoomNotFoundError } from "../room-errors";
import { Admission, RoomGateway } from "../room-gateway";
import { RoomService } from "../room-service";
import { lobbyRoom } from "./fixtures";

// Keeps each update, as the real service does, so a second change sees the first.
export const fakeRoomService = (rooms: ReadonlyArray<Room> = [lobbyRoom]) => {
  const stored = new Map(rooms.map((room) => [room.code, room]));
  const findRoom = (code: string) => {
    const room = stored.get(code);
    return room ? Effect.succeed(room) : Effect.fail(new RoomNotFoundError({ code }));
  };
  const save = (room: Room) => {
    stored.set(room.code, room);
    return room;
  };
  return Layer.succeed(RoomService, {
    create: (input) => Effect.sync(() => save({ ...lobbyRoom, ...input, code: "NEW123" })),
    getByCode: findRoom,
    listByUser: (userId) =>
      Effect.sync(() => [...stored.values()].filter((room) => room.createdBy === userId)),
    update: (code, changes) => Effect.map(findRoom(code), (room) => save({ ...room, ...changes })),
  });
};

export const fakeRoomGateway = (overrides: Partial<RoomGateway["Service"]> = {}) =>
  Layer.succeed(RoomGateway, {
    admission: () => Effect.succeed(Admission.Admitted()),
    revokeDisplay: () => Effect.void,
    loadPack: () => Effect.void,
    switchGame: () => Effect.void,
    steer: () => Effect.void,
    ...overrides,
  });

export const fakeAiQuota = (overrides: Partial<AiQuota["Service"]> = {}) =>
  Layer.succeed(AiQuota, { consume: () => Effect.void, ...overrides });
