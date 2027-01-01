import type { ClientContext } from "@partyround/game-sdk";
import type { QuizTeam } from "@partyround/schema";
import { revealModelOf, type RevealModel, type SideOutcome } from "./reveal-model";
import type { ReviewItem } from "./view";

/** A question already shown, as a player looks back at it. */
export interface ReviewEntry {
  /** Unique in the game: a pack may be played again in a later round. */
  readonly key: string;
  readonly round: number;
  /** Its place among the questions shown in its round, from 1. */
  readonly number: number;
  /** The answer, the explanation and how every side did, as the reveal showed it. */
  readonly reveal: RevealModel;
}

/** One side's standing once a round was over, as its results showed it. */
export interface RoundStanding {
  readonly sideId: string;
  readonly name: string;
  readonly score: number;
  readonly isViewer: boolean;
}

export interface RoundResult {
  readonly round: number;
  /** Highest score first; points of every round up to this one, as the results showed them. */
  readonly standings: ReadonlyArray<RoundStanding>;
}

const keyOf = (item: ReviewItem) => `${item.round}:${item.question.id}`;

const entriesOf = (
  review: ReadonlyArray<ReviewItem>,
  teams: ReadonlyArray<QuizTeam>,
  context: ClientContext,
): ReadonlyArray<ReviewEntry> =>
  review.map((item, index) => {
    const earlierInRound = review.slice(0, index).filter((other) => other.round === item.round);
    const reveal = { questionId: item.question.id, ...item };
    return {
      key: keyOf(item),
      round: item.round,
      number: earlierInRound.length + 1,
      reveal: revealModelOf(reveal, item.question, teams, item.answers, context),
    };
  });

/** Every question shown in the game, the latest first. */
export const reviewEntriesOf = (
  review: ReadonlyArray<ReviewItem>,
  teams: ReadonlyArray<QuizTeam>,
  context: ClientContext,
): ReadonlyArray<ReviewEntry> => [...entriesOf(review, teams, context)].reverse();

const scoreOf = (
  entries: ReadonlyArray<ReviewEntry>,
  outcomeOf: (entry: ReviewEntry) => SideOutcome | undefined,
) => entries.reduce((sum, entry) => sum + (outcomeOf(entry)?.points ?? 0), 0);

const resultOf = (
  round: number,
  entries: ReadonlyArray<ReviewEntry>,
  sides: ReadonlyArray<SideOutcome>,
): RoundResult => {
  const upToRound = entries.filter((entry) => entry.round <= round);
  const outcomeIn = (side: SideOutcome) => (entry: ReviewEntry) =>
    entry.reveal.outcomes.find((outcome) => outcome.sideId === side.sideId);
  const standings = sides.map((side) => ({
    sideId: side.sideId,
    name: side.name,
    score: scoreOf(upToRound, outcomeIn(side)),
    isViewer: side.isViewer,
  }));
  return { round, standings: [...standings].sort((left, right) => right.score - left.score) };
};

/**
 * The results of every round already over, the latest first, rebuilt from the questions shown so
 * a phone can still open them after the host moved on. `finishedUpTo` is the last round over.
 */
export const roundResultsOf = (
  review: ReadonlyArray<ReviewItem>,
  teams: ReadonlyArray<QuizTeam>,
  context: ClientContext,
  finishedUpTo: number,
): ReadonlyArray<RoundResult> => {
  const entries = entriesOf(review, teams, context);
  const sides = entries.at(-1)?.reveal.outcomes ?? [];
  const rounds = [...new Set(entries.map((entry) => entry.round))];
  const finished = rounds.filter((round) => round <= finishedUpTo);
  return finished.map((round) => resultOf(round, entries, sides)).reverse();
};
