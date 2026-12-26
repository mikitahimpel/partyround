import type { Seat } from "@partyround/game-core";
import { projectQuizClient, type QuizView } from "@partyround/game-quiz";
import type { SignalView } from "@partyround/game-signal";
import { projectWhoAmIClient, type WhoAmIView } from "@partyround/game-who-am-i";
import type { Role } from "@partyround/schema";
import {
  emptyBoard,
  nameOf,
  rankedBoard,
  type Board,
  type BoardEntry,
  type BoardMark,
} from "./board-entry";

// The display watches as nobody, so no projection treats any player as "me".
export const DISPLAY_VIEWER = "";

const displayContext = (seats: ReadonlyArray<Seat>) => ({ viewer: DISPLAY_VIEWER, seats });

const roleMark = (role: Role, turnRole: Role | undefined): BoardMark => {
  if (role.isGuessed) return "guessed";
  if (role === turnRole) return "turn";
  return "none";
};

// While roles are being written nobody can have guessed, so the board waits for the guessing.
export const whoAmIBoard = (view: WhoAmIView, seats: ReadonlyArray<Seat>): Board => {
  if (view._tag === "Writing") return emptyBoard;
  const model = projectWhoAmIClient(view, displayContext(seats));
  const entries = model.roles.map((role): BoardEntry => ({
    id: role.createdTo,
    name: nameOf(seats, role.createdTo),
    score: null,
    mark: roleMark(role, model.turnRole),
  }));
  return { kind: "guesses", entries };
};

export const quizBoard = (view: QuizView, seats: ReadonlyArray<Seat>): Board => {
  const model = projectQuizClient(view, displayContext(seats));
  if (model.teamStandings.length > 0) {
    return rankedBoard(
      model.teamStandings.map((team) => ({
        id: team.teamId,
        name: team.teamName,
        score: team.score,
        mark: "none",
      })),
    );
  }
  return rankedBoard(
    model.scores.map((score) => ({
      id: score.playerId,
      name: score.name,
      score: score.score,
      mark: model.answeredPlayerIds.includes(score.playerId) ? "guessed" : "none",
    })),
  );
};

const signalPoints = (view: SignalView) => {
  if (view._tag === "Choosing") return [];
  if (view._tag === "GameOver") return view.standings;
  return view.scores;
};

const signalSender = (view: SignalView) =>
  view._tag === "Sending" || view._tag === "Revealing" ? view.round.senderId : null;

export const signalBoard = (view: SignalView, seats: ReadonlyArray<Seat>): Board => {
  const sender = signalSender(view);
  return rankedBoard(
    signalPoints(view).map((score) => ({
      id: score.playerId,
      name: nameOf(seats, score.playerId),
      score: score.points,
      mark: score.playerId === sender ? "turn" : "none",
    })),
  );
};
