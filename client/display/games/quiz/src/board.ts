import { projectQuizClient, type QuizModel, type QuizView } from "@partyround/game-quiz";
import { scoreBoard, seatColor, seatRow, type Board, type Seats } from "@partyround/display-model";

// A big screen watches as nobody, so no projection treats any player as "me".
const NOBODY = "";

export const watcherModel = (view: QuizView, seats: Seats): QuizModel =>
  projectQuizClient(view, { viewer: NOBODY, seats });

const teamBoard = (model: QuizModel): Board =>
  scoreBoard(
    model.teamStandings.map((team, index) => ({
      id: team.teamId,
      name: team.teamName,
      color: seatColor(index),
      points: team.score,
      mark: "none",
    })),
  );

const playerBoard = (model: QuizModel, seats: Seats): Board =>
  scoreBoard(
    model.scores.map((score) => ({
      ...seatRow(seats, score.playerId),
      points: score.score,
      mark: model.answeredPlayerIds.includes(score.playerId) ? "done" : "none",
    })),
  );

/** Teams rank as teams; otherwise players rank by points, ticked once they answered. */
export const quizBoard = (view: QuizView, seats: Seats): Board => {
  const model = watcherModel(view, seats);
  if (model.teamStandings.length > 0) {
    return teamBoard(model);
  }
  return playerBoard(model, seats);
};
