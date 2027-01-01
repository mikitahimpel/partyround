import { Effect, Layer } from "effect";
import type { OwnedRoom } from "@partyround/protocol-display";
import type { Room } from "@partyround/schema";
import { UserService } from "@partyround/server-auth";
import { LinkedHosts } from "@partyround/server-display";
import { RoomService } from "@partyround/server-room-contract";

const ownedRoomOf = (room: Room): OwnedRoom => ({
  code: room.code,
  name: room.name,
  mode: room.mode,
  status: room.status,
});

// A failed lookup is a database fault, not something a TV can act on.
export const LinkedHostsLive = Layer.effect(
  LinkedHosts,
  Effect.gen(function* () {
    const rooms = yield* RoomService;
    const users = yield* UserService;
    return {
      name: (userId) =>
        users.getByIds([userId]).pipe(
          Effect.map((found) => found[0]?.name ?? ""),
          Effect.orDie,
        ),
      rooms: (userId) =>
        rooms.listByUser(userId).pipe(
          Effect.map((owned) => owned.map(ownedRoomOf)),
          Effect.orDie,
        ),
    };
  }),
);
