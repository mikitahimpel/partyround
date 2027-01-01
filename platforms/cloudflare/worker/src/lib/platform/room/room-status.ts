import type { RoomPhase } from "@partyround/game-sdk";
import type { Room } from "@partyround/schema";

type SavedStatus = Room["status"];

// What the room list (the host's saved rooms) says about a room whose Durable Object is in a
// phase: its lobby is open, a game is on from the countdown, or the last game is over.
const STATUS_BY_PHASE = {
  Lobby: "open",
  Starting: "active",
  Playing: "active",
  Finished: "completed",
} as const satisfies Record<RoomPhase, SavedStatus>;

/** The saved status a room's phase stands for. */
export const statusOfPhase = (phase: RoomPhase): SavedStatus => STATUS_BY_PHASE[phase];

/**
 * The status to save, or none to leave the row alone. A room the host put away (archived)
 * stays put away whatever its socket does, and a status already saved is not written again.
 */
export const statusToSave = (saved: SavedStatus, phase: RoomPhase): SavedStatus | undefined => {
  if (saved === "archived") return undefined;
  const next = statusOfPhase(phase);
  return next === saved ? undefined : next;
};

/**
 * The status to save once the room's Durable Object empties and forgets its state: a room that
 * played a game has ended, one that never did never started. Live states would otherwise stay in
 * the list for good.
 */
export const statusWhenEmptied = (saved: SavedStatus, played: boolean): SavedStatus | undefined => {
  if (saved !== "open" && saved !== "active") return undefined;
  return played ? "completed" : "created";
};
