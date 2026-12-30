import {
  DEFAULT_BOARD_SIZE,
  roundAt,
  sizeOfSet,
  valueOf,
  valueRange as roundValueRange,
  type BoardSize,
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
  rounds: Array<EditableBoardRound>;
  final?: EditableFinal;
}

export interface EditableBoardRound {
  themes: Array<EditableBoardTheme>;
}

export interface EditableFinal {
  theme: string;
  question: string;
  answer: string;
  image?: unknown;
}

const DEFAULT_SET_ID = "my-board";

const blankQuestion = (): EditableBoardQuestion => ({ question: "", answer: "" });

const blankFinal = (): EditableFinal => ({ theme: "", question: "", answer: "" });

/** Takes the first `length` items, adding blanks after them when there are fewer. */
const fitted = <T>(items: ReadonlyArray<T>, length: number, blank: () => T): Array<T> =>
  Array.from({ length }, (_value, index) => items[index] ?? blank());

const fittedTheme = (theme: EditableBoardTheme | undefined, size: BoardSize) => ({
  ...(theme ?? { title: "" }),
  questions: fitted(theme?.questions ?? [], size.questions, blankQuestion),
});

const fittedRound = (round: EditableBoardRound | undefined, size: BoardSize) => ({
  themes: Array.from({ length: size.themes }, (_value, index) =>
    fittedTheme(round?.themes[index], size),
  ),
});

/**
 * The set at another size: the cells that fit keep what is written in them, new cells start
 * blank. `final` is the final to bring back when it was switched off and on again.
 */
export const resizedSet = (
  set: EditableBoardSet,
  size: BoardSize,
  final: EditableFinal | undefined = set.final,
): EditableBoardSet => {
  const { final: _final, ...rest } = set;
  const rounds = Array.from({ length: size.rounds }, (_value, index) =>
    fittedRound(set.rounds[index], size),
  );
  return { ...rest, rounds, ...(size.final ? { final: final ?? blankFinal() } : {}) };
};

/** The set's rounds, themes a round, questions a theme and final, read off its first round. */
export const boardSizeOf = (set: EditableBoardSet): BoardSize => sizeOfSet(set);

const isWritten = (question: EditableBoardQuestion) =>
  question.question.trim() !== "" || question.answer.trim() !== "" || question.image !== undefined;

const writtenCells = (set: EditableBoardSet) =>
  set.rounds.flatMap((round, roundIndex) =>
    round.themes.flatMap((theme, themeIndex) =>
      theme.questions.flatMap((question, row) =>
        isWritten(question) ? [`${roundIndex}/${themeIndex}/${row}`] : [],
      ),
    ),
  );

/** How many written questions a resize would drop, so the editor can ask before it does. */
export const droppedQuestions = (set: EditableBoardSet, size: BoardSize): number => {
  const kept = new Set(writtenCells(resizedSet(set, size)));
  return writtenCells(set).filter((cell) => !kept.has(cell)).length;
};

/** A board of the default size with every cell in place and nothing written yet. */
export const emptyBoardSet = (language: string): EditableBoardSet =>
  resizedSet({ id: DEFAULT_SET_ID, title: "", locale: language, rounds: [] }, DEFAULT_BOARD_SIZE);

/** What the cell in this row is worth, for the label beside it. */
export const valueAt = (roundIndex: number, row: number): number =>
  valueOf(roundAt(roundIndex), row);

/** The round's value range for its number of questions, as the round's heading says it. */
export const valueRange = (roundIndex: number, questions: number): string => {
  const { low, high } = roundValueRange(roundAt(roundIndex), questions);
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
