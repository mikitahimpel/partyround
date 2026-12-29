import { Data } from "effect";
import { AsyncResult } from "effect/reactivity";
import type { Room } from "@partyround/schema";

export type RoomsResult = AsyncResult.AsyncResult<ReadonlyArray<Room>, unknown>;

/** The host's rooms in two groups: the ones still to play in, then the ones that ended. */
export type RoomsView = Data.TaggedEnum<{
  Loading: {};
  Error: {};
  Empty: {};
  List: {
    readonly rooms: ReadonlyArray<Room>;
    readonly current: ReadonlyArray<Room>;
    readonly ended: ReadonlyArray<Room>;
  };
}>;
export const RoomsView = Data.taggedEnum<RoomsView>();

const ENDED_STATUSES: ReadonlySet<Room["status"]> = new Set(["completed", "archived"]);

export const isEnded = (room: Room): boolean => ENDED_STATUSES.has(room.status);

const listOf = (rooms: ReadonlyArray<Room>): RoomsView =>
  RoomsView.List({
    rooms,
    current: rooms.filter((room) => !isEnded(room)),
    ended: rooms.filter(isEnded),
  });

// A failed load that is being retried shows the skeleton again, so the retry visibly runs.
export function roomsViewOf(result: RoomsResult): RoomsView {
  if (AsyncResult.isInitial(result)) return RoomsView.Loading();
  if (AsyncResult.isFailure(result)) {
    return result.waiting ? RoomsView.Loading() : RoomsView.Error();
  }
  if (result.value.length === 0) return RoomsView.Empty();
  return listOf(result.value);
}

export type RoomStats = {
  readonly hosted: number;
  readonly open: number;
  readonly seats: number;
};

export function roomStatsOf(rooms: ReadonlyArray<Room>): RoomStats {
  const open = rooms.filter((room) => !isEnded(room));
  const seats = rooms.reduce((total, room) => total + room.maxPlayers, 0);
  return { hosted: rooms.length, open: open.length, seats };
}
