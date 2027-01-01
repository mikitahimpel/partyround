// Contestants play; the room's host presents and judges, so the room seats one more.
export const MIN_CONTESTANTS = 2;
export const MAX_CONTESTANTS = 8;
export const MIN_PLAYERS = MIN_CONTESTANTS + 1;
export const MAX_PLAYERS = MAX_CONTESTANTS + 1;

// A board's shape is the pack's choice; the defaults are the classic two rounds of five by five
// and a final. Fewer than two themes or questions is no longer a board, and past six of either the
// grid stops fitting a phone; a third round is as long as a party wants to sit.
export const MIN_THEMES_PER_ROUND = 2;
export const MAX_THEMES_PER_ROUND = 6;
export const MIN_QUESTIONS_PER_THEME = 2;
export const MAX_QUESTIONS_PER_THEME = 6;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 3;

export const THEMES_PER_ROUND = 5;
export const QUESTIONS_PER_THEME = 5;
export const ROUNDS = 2;

/** How many rounds, themes a round and questions a theme a pack has, and whether it ends on a
 * final question. */
export interface BoardSize {
  readonly rounds: number;
  readonly themes: number;
  readonly questions: number;
  readonly final: boolean;
}

export const DEFAULT_BOARD_SIZE: BoardSize = {
  rounds: ROUNDS,
  themes: THEMES_PER_ROUND,
  questions: QUESTIONS_PER_THEME,
  final: true,
};

/** Every question a pack of this size holds, the final included. */
export const questionCountOf = (size: BoardSize): number =>
  size.rounds * size.themes * size.questions + (size.final ? 1 : 0);

// A question's value comes from its row, a hundred a step; each round is worth more than the last.
const VALUE_STEP = 100;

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

// A game without a host (docs/board-hostless.md): time to type an answer, for the AI judge to
// answer before the table votes instead, for the vote itself, and to read the verdict.
export const ANSWER_WINDOW_MS = 20_000;
export const JUDGE_TIMEOUT_MS = 8_000;
export const VOTE_WINDOW_MS = 15_000;
export const REVEAL_HOLD_MS = 5_000;

export const OPEN_TIMER_ID = "board:open";
export const ANSWER_TIMER_ID = "board:answer";
export const JUDGE_TIMER_ID = "board:judge";
export const VOTE_TIMER_ID = "board:vote";
export const CONTINUE_TIMER_ID = "board:continue";
export const BUZZ_TIMER_ID = "board:buzz";
export const BID_TIMER_ID = "board:bid";
export const WAGER_TIMER_ID = "board:wager";
export const FINAL_ANSWER_TIMER_ID = "board:final-answer";

/** How long the buzzers stay shut while a question of this length is read out. */
export const readingTimeFor = (question: string) =>
  Math.min(READING_MAX_MS, READING_BASE_MS + question.length * READING_MS_PER_CHARACTER);

/** What the cell in this row is worth in this round: 100…500, then 200…1000. */
export const valueOf = (round: number, row: number): number => VALUE_STEP * round * (row + 1);

/** The values of a round's rows, from the cheapest up. */
export const roundValues = (round: number, questions: number): ReadonlyArray<number> =>
  Array.from({ length: questions }, (_value, row) => valueOf(round, row));

/** The round a set's `rounds[index]` is played as. */
export const roundAt = (index: number): number => index + 1;

/** The cheapest and the dearest cell of a round of this many questions a theme. */
export const valueRange = (round: number, questions: number) => ({
  low: valueOf(round, 0),
  high: valueOf(round, questions - 1),
});
