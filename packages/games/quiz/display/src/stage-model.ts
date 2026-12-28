import { picturesOf, QuizView } from "@partyround/game-quiz";
import type { ImageRef, PublicQuizQuestion } from "@partyround/schema";
import { seatRow, type Seats, type StageTypeRole } from "@partyround/display-model";

import { watcherModel } from "./board.ts";

export interface QuizTokenEntry {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly lit: boolean;
}

/** Every player's token, lit once they have answered the open question. */
export const answerTokens = (view: QuizView, seats: Seats): ReadonlyArray<QuizTokenEntry> => {
  const answered = watcherModel(view, seats).answeredPlayerIds;
  return seats.map((seat) => ({
    ...seatRow(seats, seat.playerId),
    lit: answered.includes(seat.playerId),
  }));
};

export const lockedInLabel = (tokens: ReadonlyArray<QuizTokenEntry>): string =>
  `${tokens.filter((token) => token.lit).length} of ${tokens.length} locked in`;

/** What the stage is about, after "Quiz ·" in the header. */
export const quizEyebrow = (view: QuizView): string =>
  QuizView.match(view, {
    Planning: ({ round }) => `Round ${round}`,
    Answering: ({ index, questions }) => `Question ${index + 1} of ${questions.length}`,
    RoundOver: ({ round }) => `Round ${round} complete`,
  });

const rightCount = (view: QuizView, questionId: string) =>
  view._tag === "Planning"
    ? 0
    : view.answers.filter((answer) => answer.questionId === questionId && answer.isCorrect).length;

/** "3 of 5 right" for a question once the round is over. */
export const rightLabel = (view: QuizView, questionId: string, players: number): string =>
  `${rightCount(view, questionId)} of ${players} right`;

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"] as const;

/** The letter an answer is read out by: "A" for the first. */
export const optionKey = (position: number): string =>
  OPTION_KEYS[position] ?? String(position + 1);

// The open question and the one after it, so the next pictures are loaded before they show.
const PRELOAD_AHEAD = 1;

/** Every picture a screen should have ready: the open question's and the next one's. */
export const upcomingStagePictures = (view: QuizView): ReadonlyArray<ImageRef> =>
  view._tag === "Answering"
    ? view.questions.slice(view.index, view.index + 1 + PRELOAD_AHEAD).flatMap(picturesOf)
    : [];

/** Answers with pictures stand as picture cards; one picture is enough to switch the grid. */
export const hasPictureOptions = (question: PublicQuizQuestion): boolean =>
  question.options.some((option) => option.image !== undefined);

/** A question beside its picture reads a size smaller, so both fit the row. */
export const questionTextRole = (question: PublicQuizQuestion | undefined): StageTypeRole =>
  question?.image === undefined ? "headline" : "title";
