import type { OwnedRoom } from "@partyround/protocol-display";
import type { RoomStatus } from "@partyround/schema";

/** Where a host's room stands, as its card on the TV says it. */
export type Standing = "playing" | "lobby" | "notStarted" | "ended";

export const standingOf = (status: RoomStatus | undefined): Standing => {
  if (status === "active") return "playing";
  if (status === "open") return "lobby";
  if (status === "completed" || status === "archived") return "ended";
  return "notStarted";
};

// A game on now first, then lobbies waiting for players, then the rest; the server's order
// (newest first) stays within each group.
const STANDING_ORDER: Readonly<Record<Standing, number>> = {
  playing: 0,
  lobby: 1,
  notStarted: 2,
  ended: 3,
};

export const inShowOrder = (rooms: ReadonlyArray<OwnedRoom>): ReadonlyArray<OwnedRoom> =>
  // A copy sorted in place: Hermes on tvOS may not have toSorted yet.
  rooms
    .map((room, index) => ({ room, index }))
    .sort((a, b) => {
      const byStanding =
        STANDING_ORDER[standingOf(a.room.status)] - STANDING_ORDER[standingOf(b.room.status)];
      return byStanding === 0 ? a.index - b.index : byStanding;
    })
    .map(({ room }) => room);
