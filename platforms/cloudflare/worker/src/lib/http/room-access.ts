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

/**
 * What a guest (a name and a room code, no account) is refused, one message per capability, so
 * the client can say what needs an account. Guests may join, play and leave rooms.
 */
export const GuestRefusal = {
  createRoom: "Guest users cannot create rooms",
  useLibrary: "Guest users cannot use the library",
  generatePack: "Guest users cannot generate packs",
  planNights: "Guest users cannot plan game nights",
  uploadImage: "Guest users cannot upload images",
  generateImage: "Guest users cannot generate images",
  removeImage: "Guest users cannot delete images",
} as const;

export type GuestRefusal = (typeof GuestRefusal)[keyof typeof GuestRefusal];

export const requireRegisteredUser = Effect.fn("requireRegisteredUser")(function* (
  refusal: GuestRefusal,
) {
  const user = yield* CurrentUser;
  if (user.isGuest) {
    return yield* new RoomAccessDeniedError({ message: refusal });
  }
  return user;
});

export const ensureJoinableStatus = (room: Room) =>
  JOINABLE_ROOM_STATUSES.has(room.status)
    ? Effect.succeed(room)
    : Effect.fail(new RoomNotAcceptingPlayersError({ code: room.code, status: room.status }));
