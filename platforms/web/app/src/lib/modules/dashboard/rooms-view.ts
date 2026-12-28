import { AsyncResult } from "effect/reactivity";
import type { Room } from "@partyround/schema";

export type RoomsResult = AsyncResult.AsyncResult<ReadonlyArray<Room>, unknown>;

export type RoomsView =
  | { readonly _tag: "Loading" }
  | { readonly _tag: "Error" }
  | { readonly _tag: "Empty" }
  | { readonly _tag: "List"; readonly rooms: ReadonlyArray<Room> };

// A failed load that is being retried shows the skeleton again, so the retry visibly runs.
export function roomsViewOf(result: RoomsResult): RoomsView {
  if (AsyncResult.isInitial(result)) return { _tag: "Loading" };
  if (AsyncResult.isFailure(result)) {
    return result.waiting ? { _tag: "Loading" } : { _tag: "Error" };
  }
  if (result.value.length === 0) return { _tag: "Empty" };
  return { _tag: "List", rooms: result.value };
}

export type RoomStats = {
  readonly hosted: number;
  readonly open: number;
  readonly seats: number;
};

export function roomStatsOf(rooms: ReadonlyArray<Room>): RoomStats {
  const open = rooms.filter((room) => room.status !== "completed" && room.status !== "archived");
  const seats = rooms.reduce((total, room) => total + room.maxPlayers, 0);
  return { hosted: rooms.length, open: open.length, seats };
}
