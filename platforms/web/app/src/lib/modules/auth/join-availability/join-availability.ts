import { AsyncResult } from "effect/reactivity";
import type { Room, RoomStatus } from "@partyround/schema";
import { isNotFound } from "$lib/core";

/**
 * What the join page can offer for a code: a seat, or an honest reason there is none, including
 * a code that belongs to a TV (its pairing code, typed where the room's belongs).
 */
export type JoinAvailability = "checking" | "open" | "missing" | "ended" | "tv-code";

// A finished room never takes players again. A running one ("active") still shows the seat
// form: the join answers that the game is on, and the guest waits for the next one.
const ENDED_STATUSES: ReadonlyArray<RoomStatus> = ["completed", "archived"];

type PairingCheck = { readonly pairing: boolean };

// No room has the code: a TV's pairing code says so; anything else, or a check that failed,
// is simply no room.
const missingOrTvCode = <E>(
  pairingCheck: AsyncResult.AsyncResult<PairingCheck, E>,
): JoinAvailability => {
  if (AsyncResult.isSuccess(pairingCheck))
    return pairingCheck.value.pairing ? "tv-code" : "missing";
  if (AsyncResult.isFailure(pairingCheck)) return "missing";
  return "checking";
};

export const joinAvailability = <E, F>(
  result: AsyncResult.AsyncResult<Room, E>,
  pairingCheck: AsyncResult.AsyncResult<PairingCheck, F>,
): JoinAvailability => {
  if (AsyncResult.isSuccess(result)) {
    return ENDED_STATUSES.includes(result.value.status) ? "ended" : "open";
  }
  if (AsyncResult.isFailure(result)) {
    // Any other failure (offline, a server error) keeps the form; the join says what went wrong.
    return isNotFound(result.cause) ? missingOrTvCode(pairingCheck) : "open";
  }
  return "checking";
};
