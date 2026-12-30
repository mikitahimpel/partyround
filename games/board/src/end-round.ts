import { type Localized, pluralOf } from "@partyround/schema";

interface Themes {
  readonly themes: ReadonlyArray<{ readonly cells: ReadonlyArray<{ readonly played: boolean }> }>;
}

/** How many questions are still on the board, open to pick. */
export const unplayedCount = (board: Themes) =>
  board.themes.reduce(
    (total, theme) => total + theme.cells.filter((cell) => !cell.played).length,
    0,
  );

export const END_ROUND: Localized = { en: "End the round", ru: "Закончить раунд" };

const questionsLeft = (count: number) =>
  `${count} ${pluralOf("en", count, { one: "question", other: "questions" })}`;

/**
 * The host's question before a round ends early: it names what is lost, so the phone and the TV
 * remote ask the same thing in the same words.
 */
export const endRoundConfirm = (unplayed: number) =>
  ({
    title: { en: "End this round?", ru: "Закончить раунд?" },
    message: {
      en: `${questionsLeft(unplayed)} left on the board will be skipped.`,
      ru: `Несыгранные вопросы пропадут: ${unplayed}.`,
    },
    action: END_ROUND,
  }) satisfies Record<string, Localized>;
