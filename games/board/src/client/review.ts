import { findSeat, type ClientContext } from "@partyround/game-sdk";
import type { ImageRef } from "@partyround/schema";
import type { BoardView, ReviewCell } from "../view/view-schema";
import type { AttemptLine } from "./model";

/** A cell already shown, as a player looks back at it. */
export interface BoardReviewEntry {
  /** Unique in the game: its round, theme column and value. */
  readonly key: string;
  readonly round: number;
  /** Its place among the cells shown in its round, from 1. */
  readonly number: number;
  readonly theme: string;
  readonly value: number;
  readonly question: string;
  readonly image: ImageRef | undefined;
  readonly answer: string;
  /** Who answered it, in order, and the points each answer moved: a minus for a wrong one. */
  readonly attempts: ReadonlyArray<AttemptLine>;
  /** The viewer's own answer to it, when they gave one. */
  readonly mine: AttemptLine | undefined;
}

const reviewOf = (view: BoardView): ReadonlyArray<ReviewCell> =>
  view._tag === "Setup" ? [] : (view.review ?? []);

const entryOf = (cell: ReviewCell, number: number, context: ClientContext): BoardReviewEntry => {
  const attempts = cell.attempts.map((attempt) => ({
    player: {
      id: attempt.playerId,
      name: findSeat(context.seats, attempt.playerId)?.name ?? attempt.playerId,
      isYou: attempt.playerId === context.viewer,
    },
    points: attempt.points,
  }));
  return {
    key: `${cell.round}:${cell.theme}:${cell.value}`,
    round: cell.round,
    number,
    theme: cell.theme,
    value: cell.value,
    question: cell.question,
    image: cell.image,
    answer: cell.answer,
    attempts,
    mine: attempts.find((attempt) => attempt.player.isYou),
  };
};

/** Every cell shown in the game, the latest first. */
export const boardReviewOf = (
  view: BoardView,
  context: ClientContext,
): ReadonlyArray<BoardReviewEntry> => {
  const cells = reviewOf(view);
  const entries = cells.map((cell, index) => {
    const number = cells.slice(0, index).filter((other) => other.round === cell.round).length + 1;
    return entryOf(cell, number, context);
  });
  return entries.reverse();
};
