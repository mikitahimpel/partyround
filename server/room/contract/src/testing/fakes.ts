import { Effect, Layer } from "effect";
import type { Room } from "@partyround/schema";
import { AiQuota } from "../ai-quota";
import { RoomNotFoundError } from "../room-errors";
import { Admission, RoomGateway } from "../room-gateway";
import { RoomService } from "../room-service";
import { lobbyRoom } from "./fixtures";

export const fakeRoomService = (rooms: ReadonlyArray<Room> = [lobbyRoom]) => {
  const findRoom = (code: string) => {
    const room = rooms.find((candidate) => candidate.code === code);
    return room ? Effect.succeed(room) : Effect.fail(new RoomNotFoundError({ code }));
  };
  return Layer.succeed(RoomService, {
    create: (input) => Effect.succeed({ ...lobbyRoom, ...input, code: "NEW123" }),
    getByCode: findRoom,
    listByUser: (userId) => Effect.succeed(rooms.filter((room) => room.createdBy === userId)),
    update: (code, changes) => Effect.map(findRoom(code), (room) => ({ ...room, ...changes })),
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
