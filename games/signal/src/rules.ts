export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;

export const CANDIDATES_PER_ROUND = 6;
export const GRID_SIZE = 16;
export const CLUES_PER_ROUND = 3;

export const MIN_CYCLES = 1;
export const MAX_CYCLES = 3;
export const DEFAULT_CYCLES = 1;

export const SEND_WINDOW_MS = 45_000;
export const CLUE_WINDOW_MS = 8_000;

export const SEND_TIMER_ID = "signal:send";
export const CLUE_TIMER_ID = "signal:clue";

// A guesser who locks earlier risks more, so earlier locks are worth more.
export const LOCK_POINTS = { 1: 3, 2: 2, 3: 1 } as const;
export const SENDER_POINTS_PER_CORRECT_GUESSER = 1;
export const SENDER_FIRST_CLUE_BONUS = 2;
