import { AsyncResult } from "effect/reactivity";
import type { Room, RoomStatus } from "@partyround/schema";
import { isNotFound } from "$lib/core";

/** What the join page can offer for a code: a seat, or an honest reason there is none. */
export type JoinAvailability = "checking" | "open" | "missing" | "ended";

// A finished room never takes players again. A running one ("active") still shows the seat
// form: the join answers that the game is on, and the guest waits for the next one.
const ENDED_STATUSES: ReadonlyArray<RoomStatus> = ["completed", "archived"];

export const joinAvailability = <E>(result: AsyncResult.AsyncResult<Room, E>): JoinAvailability => {
  if (AsyncResult.isSuccess(result)) {
    return ENDED_STATUSES.includes(result.value.status) ? "ended" : "open";
  }
  if (AsyncResult.isFailure(result)) {
    // Any other failure (offline, a server error) keeps the form; the join says what went wrong.
    return isNotFound(result.cause) ? "missing" : "open";
  }
  return "checking";
};
