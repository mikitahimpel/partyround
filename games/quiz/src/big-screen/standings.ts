import { Standee, Standings, NOBODY, type Seats } from "@partyround/game-sdk/screen";
import { projectQuizClient, type QuizModel } from "../client";
import type { QuizView } from "../view";

export const watcherModel = (view: QuizView, seats: Seats): QuizModel =>
  projectQuizClient(view, { viewer: NOBODY, seats });

const teamStandings = (model: QuizModel): Standings =>
  Standings.Scores({
    entries: model.teamStandings.map((team, tone) => ({
      standee: Standee.Team({ teamId: team.teamId, name: team.teamName, tone }),
      points: team.score,
      mark: "none",
    })),
  });

const playerStandings = (model: QuizModel): Standings =>
  Standings.Scores({
    entries: model.scores.map((score) => ({
      standee: Standee.Player({ playerId: score.playerId }),
      points: score.score,
      mark: model.answeredPlayerIds.includes(score.playerId) ? "done" : "none",
    })),
  });

/** Teams rank as teams; otherwise players rank by points, ticked once they answered. */
export const quizStandings = (view: QuizView, seats: Seats): Standings => {
  const model = watcherModel(view, seats);
  if (model.teamStandings.length > 0) {
    return teamStandings(model);
  }
  return playerStandings(model);
};
