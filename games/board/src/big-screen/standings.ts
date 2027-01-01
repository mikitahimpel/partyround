import { Standee, Standings, type Seats, type StandingMark } from "@partyround/game-sdk/screen";
import type { Score } from "../schema/state";
import { BoardView } from "../view/view-schema";

const scoresOf = (view: BoardView): ReadonlyArray<Score> => {
  if (view._tag === "Setup") return [];
  if (view._tag === "GameOver") return view.standings;
  return view.scores;
};

/** Who holds the turn: the player answering, or else the player in control of the board. */
const turnOf = (view: BoardView): string | null => {
  if ("responderId" in view) return view.responderId;
  return "chooserId" in view ? view.chooserId : null;
};

/** Who has done their part of a sealed moment: bid, wagered or answered. */
const doneOf = (view: BoardView): ReadonlyArray<string> =>
  BoardView.match(view, {
    Bidding: ({ bidders }) => bidders,
    FinalWagers: ({ wagered }) => wagered,
    FinalAnswers: ({ answered }) => answered,
    FinalJudging: ({ verdicts }) => verdicts.map((verdict) => verdict.playerId),
    Setup: () => [],
    Picking: () => [],
    Gifting: () => [],
    Reading: () => [],
    Buzzing: () => [],
    Answering: () => [],
    Typing: () => [],
    Checking: () => [],
    Voting: ({ voted }) => voted,
    Unanswered: () => [],
    Revealed: () => [],
    GameOver: () => [],
  });

const markOf = (view: BoardView, playerId: string): StandingMark => {
  if (playerId === turnOf(view)) return "turn";
  if (doneOf(view).includes(playerId)) return "done";
  return "none";
};

/** Contestants rank by points, below zero too; the host is not on the board. */
export const boardStandings = (view: BoardView, _seats: Seats): Standings => {
  const scores = scoresOf(view);
  if (scores.length === 0) return Standings.Empty();
  return Standings.Scores({
    entries: scores.map((score) => ({
      standee: Standee.Player({ playerId: score.playerId }),
      points: score.points,
      mark: markOf(view, score.playerId),
    })),
  });
};
