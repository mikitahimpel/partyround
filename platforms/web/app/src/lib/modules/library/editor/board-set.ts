import {
  QUESTIONS_PER_THEME,
  roundAt,
  THEMES_PER_ROUND,
  valueOf,
  valueRange as roundValueRange,
} from "@partyround/game-board";

// The editable shape of a board pack's content: the game's `QuestionSet` as plain JSON.
export type BoardSpecial = "gift" | "bid";

export interface EditableBoardQuestion {
  question: string;
  answer: string;
  special?: BoardSpecial;
  image?: unknown;
}

export interface EditableBoardTheme {
  title: string;
  questions: Array<EditableBoardQuestion>;
}

export interface EditableBoardSet {
  id: string;
  title: string;
  locale: string;
  rounds: Array<{ themes: Array<EditableBoardTheme> }>;
  final: { theme: string; question: string; answer: string; image?: unknown };
}

const DEFAULT_SET_ID = "my-board";
const ROUNDS = [1, 2] as const;

const blankTheme = (): EditableBoardTheme => ({
  title: "",
  questions: Array.from({ length: QUESTIONS_PER_THEME }, () => ({ question: "", answer: "" })),
});

const blankRound = () => ({ themes: Array.from({ length: THEMES_PER_ROUND }, blankTheme) });

/** A board with every cell in place and nothing written yet. */
export const emptyBoardSet = (language: string): EditableBoardSet => ({
  id: DEFAULT_SET_ID,
  title: "",
  locale: language,
  rounds: ROUNDS.map(blankRound),
  final: { theme: "", question: "", answer: "" },
});

/** What the cell in this row is worth, for the label beside it. */
export const valueAt = (roundIndex: number, row: number): number =>
  valueOf(roundAt(roundIndex), row);

/** The round's value range, as the round's heading says it. */
export const valueRange = (roundIndex: number): string => {
  const { low, high } = roundValueRange(roundAt(roundIndex));
  return `${low}–${high}`;
};

/** An empty choice means a plain question, so the field is dropped rather than left blank. */
export const setSpecial = (question: EditableBoardQuestion, value: string) => {
  if (value === "gift" || value === "bid") question.special = value;
  else delete question.special;
};

export const slugOf = (title: string) =>
  title
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64) || DEFAULT_SET_ID;
