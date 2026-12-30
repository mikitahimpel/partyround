import { MAX_PLAYERS as BOARD_MAX, MIN_PLAYERS as BOARD_MIN } from "@partyround/game-board";
import { MAX_PLAYERS as SIGNAL_MAX, MIN_PLAYERS as SIGNAL_MIN } from "@partyround/game-signal";
import type { GameModeId } from "@partyround/schema";

export interface SeatBounds {
  readonly min: number;
  readonly max: number;
}

const DEFAULT_BOUNDS: SeatBounds = { min: 2, max: 20 };

const BOUNDS: Readonly<Record<GameModeId, SeatBounds>> = {
  "who-am-i": DEFAULT_BOUNDS,
  quiz: DEFAULT_BOUNDS,
  signal: { min: SIGNAL_MIN, max: SIGNAL_MAX },
  board: { min: BOARD_MIN, max: BOARD_MAX },
};

export const seatBoundsFor = (mode: GameModeId) => BOUNDS[mode];

export const clampSeats = (mode: GameModeId, seats: number) => {
  const bounds = seatBoundsFor(mode);
  return Math.min(bounds.max, Math.max(bounds.min, seats));
};
