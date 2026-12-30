import { MAX_CONTESTANTS, MIN_CONTESTANTS } from "@partyround/game-board";

/**
 * How many play a Board game, for every line that says so ("2–8 players and a host"). The host
 * presents and judges on top of these, so the room seats one more.
 */
export const boardPlayers = { min: MIN_CONTESTANTS, max: MAX_CONTESTANTS } as const;
