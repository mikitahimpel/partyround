import type { QuizView } from "@partyround/game-quiz";

import { GameView } from "../game-view.ts";

const ANSWERED_AT = 0;

const question = {
  id: "q-olympics",
  question: "Which city hosted the first modern Olympic Games?",
  controlType: "single-select",
  difficulty: "medium",
  options: [
    { id: "o-paris", label: "Paris" },
    { id: "o-athens", label: "Athens" },
    { id: "o-london", label: "London" },
    { id: "o-rome", label: "Rome" },
  ],
} as const;

const teams: QuizView["teams"] = [];

function answersFrom(playerIds: ReadonlyArray<string>) {
  return playerIds.map((userId) => ({ questionId: question.id, userId, answeredAt: ANSWERED_AT }));
}

function answering(playerIds: ReadonlyArray<string>): GameView {
  const view: QuizView = {
    _tag: "Answering",
    round: 1,
    teams,
    questions: [question],
    answers: answersFrom(playerIds),
    index: 0,
  };
  return GameView.cases.Quiz.make({ view });
}

export const quizAsking = answering([]);

export const quizAnswering = answering(["p-ben", "p-dev"]);

export const quizRoundOver = GameView.cases.Quiz.make({
  view: {
    _tag: "RoundOver",
    round: 1,
    teams,
    questions: [question],
    answers: answersFrom(["p-ana", "p-ben", "p-chloe", "p-dev", "p-emil"]),
  },
});
