import type { ReviewEntry, RoundResult } from "@partyround/game-quiz";

/** One block of the sheet: a round's results, or a question already shown. */
export type PastBlock =
  | { readonly _tag: "Results"; readonly key: string; readonly result: RoundResult }
  | { readonly _tag: "Question"; readonly key: string; readonly entry: ReviewEntry };

/** How the viewer did on a question, for the pill and the question's own line. */
export type PastVerdict =
  | { readonly _tag: "Right"; readonly points: number; readonly asTeam: boolean }
  | { readonly _tag: "Wrong"; readonly asTeam: boolean }
  | { readonly _tag: "NoAnswer" }
  /** The viewer holds no seat in the game: they see the answer, not a verdict of their own. */
  | { readonly _tag: "Watching" };

export const verdictOfEntry = (entry: ReviewEntry): PastVerdict => {
  const own = entry.reveal.viewerOutcome;
  if (own === undefined) return { _tag: "Watching" };
  if (own.isCorrect) return { _tag: "Right", points: own.points, asTeam: own.isTeam };
  if (own.answered) return { _tag: "Wrong", asTeam: own.isTeam };
  return { _tag: "NoAnswer" };
};

const roundsOf = (history: ReadonlyArray<ReviewEntry>, results: ReadonlyArray<RoundResult>) =>
  [
    ...new Set([...history.map((entry) => entry.round), ...results.map((result) => result.round)]),
  ].sort((left, right) => right - left);

/**
 * The sheet from the top: the latest round first, its results (once it is over) above its
 * questions, and the latest question first, as they happened, read backwards.
 */
export const pastBlocksOf = (
  history: ReadonlyArray<ReviewEntry>,
  results: ReadonlyArray<RoundResult>,
): ReadonlyArray<PastBlock> =>
  roundsOf(history, results).flatMap((round): ReadonlyArray<PastBlock> => {
    const over = results
      .filter((result) => result.round === round)
      .map((result) => ({ _tag: "Results" as const, key: `results:${round}`, result }));
    const questions = history
      .filter((entry) => entry.round === round)
      .map((entry) => ({ _tag: "Question" as const, key: entry.key, entry }));
    return [...over, ...questions];
  });

/** The names of the sides that got a question right, in the order the reveal listed them. */
export const rightSidesOf = (entry: ReviewEntry): ReadonlyArray<string> =>
  entry.reveal.outcomes.filter((outcome) => outcome.isCorrect).map((outcome) => outcome.name);
