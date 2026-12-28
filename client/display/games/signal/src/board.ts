import type { Score, SignalView } from "@partyround/game-signal";
import { Board, scoreBoard, seatRow, type Seats } from "@partyround/display-model";

const senderOf = (view: SignalView): string | null =>
  view._tag === "Sending" || view._tag === "Revealing" ? view.round.senderId : null;

const lockedIds = (view: SignalView): ReadonlyArray<string> =>
  view._tag === "Revealing" ? view.locks.map((lock) => lock.playerId) : [];

const pointsOf = (view: SignalView): ReadonlyArray<Score> => {
  if (view._tag === "Choosing") {
    return [];
  }
  if (view._tag === "GameOver") {
    return view.standings;
  }
  return view.scores;
};

const markOf = (view: SignalView, playerId: string) => {
  if (playerId === senderOf(view)) {
    return "turn" as const;
  }
  if (lockedIds(view).includes(playerId)) {
    return "done" as const;
  }
  return "none" as const;
};

/** Players rank by points; the sender is marked, and guessers tick once they lock in. */
export const signalBoard = (view: SignalView, seats: Seats): Board => {
  const scores = pointsOf(view);
  if (scores.length === 0) {
    return Board.Empty();
  }
  return scoreBoard(
    scores.map((score) => ({
      ...seatRow(seats, score.playerId),
      points: score.points,
      mark: markOf(view, score.playerId),
    })),
  );
};
