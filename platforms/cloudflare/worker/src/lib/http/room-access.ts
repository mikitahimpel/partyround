import { Effect } from "effect";
import type { Room } from "@partyround/schema";
import { CurrentUser } from "@partyround/protocol-auth";
import {
  RoomAccessDeniedError,
  RoomNotAcceptingPlayersError,
  type RoomService,
} from "@partyround/server-room-contract";

const JOINABLE_ROOM_STATUSES: ReadonlySet<Room["status"]> = new Set(["created", "open"]);

type Rooms = RoomService["Service"];

export const requireOwnedRoom = Effect.fn("requireOwnedRoom")(function* (
  rooms: Rooms,
  code: string,
) {
  const user = yield* CurrentUser;
  const room = yield* rooms.getByCode(code);
  if (room.createdBy !== user.id) {
    return yield* new RoomAccessDeniedError({ message: "Not allowed for this room" });
  }
  return { user, room };
});

export const requireRegisteredUser = Effect.fn("requireRegisteredUser")(function* () {
  const user = yield* CurrentUser;
  if (user.isGuest) {
    return yield* new RoomAccessDeniedError({ message: "Guest users cannot create rooms" });
  }
  return user;
});

export const ensureJoinableStatus = (room: Room) =>
  JOINABLE_ROOM_STATUSES.has(room.status)
    ? Effect.succeed(room)
    : Effect.fail(new RoomNotAcceptingPlayersError({ code: room.code, status: room.status }));
