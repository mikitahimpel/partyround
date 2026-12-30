// Contestants play; the room's host presents and judges, so the room seats one more.
export const MIN_CONTESTANTS = 2;
export const MAX_CONTESTANTS = 8;
export const MIN_PLAYERS = MIN_CONTESTANTS + 1;
export const MAX_PLAYERS = MAX_CONTESTANTS + 1;

export const THEMES_PER_ROUND = 5;
export const QUESTIONS_PER_THEME = 5;

// A question's value comes from its row; the second round is worth double.
export const ROUND_VALUES = {
  1: [100, 200, 300, 400, 500],
  2: [200, 400, 600, 800, 1000],
} as const;

// Special cells surprise; with more than a few a round the board stops being a race.
export const MAX_SPECIALS_PER_ROUND = 3;

// Buzzers open once the host could have read the question aloud: a pause plus time per letter.
export const READING_BASE_MS = 2_000;
export const READING_MS_PER_CHARACTER = 40;
export const READING_MAX_MS = 8_000;

// A press before the buzzers open shuts that player out for this long.
export const EARLY_PRESS_LOCKOUT_MS = 1_000;

export const BUZZ_WINDOW_MS = 10_000;
export const BID_WINDOW_MS = 20_000;

// A final answer is a word or a short phrase, typed on a phone.
export const FINAL_RESPONSE_MAX_LENGTH = 120;
export const FINAL_WAGER_WINDOW_MS = 30_000;
export const FINAL_ANSWER_WINDOW_MS = 60_000;

export const OPEN_TIMER_ID = "board:open";
export const BUZZ_TIMER_ID = "board:buzz";
export const BID_TIMER_ID = "board:bid";
export const WAGER_TIMER_ID = "board:wager";
export const FINAL_ANSWER_TIMER_ID = "board:final-answer";

/** How long the buzzers stay shut while a question of this length is read out. */
export const readingTimeFor = (question: string) =>
  Math.min(READING_MAX_MS, READING_BASE_MS + question.length * READING_MS_PER_CHARACTER);

/** What the cell in this row is worth in this round. */
export const valueOf = (round: 1 | 2, row: number): number => ROUND_VALUES[round][row] ?? 0;

/** The round a set's `rounds[index]` is played as. */
export const roundAt = (index: number): 1 | 2 => (index === 0 ? 1 : 2);

/** The cheapest and the dearest cell of a round: 100 and 500, then 200 and 1000. */
export const valueRange = (round: 1 | 2) => ({
  low: valueOf(round, 0),
  high: valueOf(round, QUESTIONS_PER_THEME - 1),
});
