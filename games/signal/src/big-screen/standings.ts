import { Standee, Standings, type Seats } from "@partyround/game-sdk/screen";
import type { Score } from "../schema/state";
import type { SignalView } from "../view/view-schema";

const senderOf = (view: SignalView): string | null =>
  view._tag === "Sending" || view._tag === "Revealing" ? view.round.senderId : null;

export const lockedIds = (view: SignalView): ReadonlyArray<string> =>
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
export const signalStandings = (view: SignalView, _seats: Seats): Standings => {
  const scores = pointsOf(view);
  if (scores.length === 0) {
    return Standings.Empty();
  }
  return Standings.Scores({
    entries: scores.map((score) => ({
      standee: Standee.Player({ playerId: score.playerId }),
      points: score.points,
      mark: markOf(view, score.playerId),
    })),
  });
};
