import { Result } from "effect";
import type { Actor, GameContext } from "@partyround/game-sdk";
import type { QuizQuestion } from "@partyround/schema";
import { Quiz } from "./definition";
import type { QuizAction, QuizState } from "./schema";

export const PLAYERS = ["ana", "ben"] as const;
export const HOST = "ana";
export const NOW = 5_000;

export const QUESTIONS: ReadonlyArray<QuizQuestion> = [
  {
    id: "q1",
    question: "Pick A",
    controlType: "single-select",
    options: [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ],
    correctAnswers: ["a"],
    difficulty: "easy",
    points: 20,
  },
  {
    id: "q2",
    question: "Capital of France?",
    controlType: "text-input",
    options: [],
    correctAnswers: ["Paris"],
    difficulty: "easy",
  },
];

export const context = (overrides: Partial<GameContext> = {}): GameContext => ({
  now: NOW,
  seed: 1,
  players: PLAYERS,
  ...overrides,
});

export const actor = (playerId: string): Actor => ({
  _tag: "Player",
  playerId,
  role: playerId === HOST ? "host" : "guest",
});

export const apply = (
  state: QuizState,
  playerId: string,
  action: QuizAction,
  overrides: Partial<GameContext> = {},
) => Quiz.transition(state, { actor: actor(playerId), action }, context(overrides));

export const applyOk = (state: QuizState, playerId: string, action: QuizAction) =>
  Result.getOrThrow(apply(state, playerId, action)).state;

export const rejectionOf = (state: QuizState, playerId: string, action: QuizAction) => {
  const result = apply(state, playerId, action);
  return Result.isFailure(result) ? result.failure.reason : "Accepted";
};

export const planning = (): QuizState => Quiz.initial({}, context());

export const answering = (): QuizState =>
  applyOk(planning(), HOST, { _tag: "Configure", questions: QUESTIONS });

export const choosing = (): QuizState =>
  applyOk(planning(), HOST, { _tag: "Configure", questions: QUESTIONS, board: true });

export const answerAll = (state: QuizState, answer: QuizAction) =>
  PLAYERS.reduce((current, player) => applyOk(current, player, answer), state);

export const roundOver = (): QuizState => {
  const first = answerAll(answering(), {
    _tag: "SubmitAnswer",
    questionId: "q1",
    selectedOptionIds: ["a"],
  });
  return answerAll(first, { _tag: "SubmitAnswer", questionId: "q2", textAnswer: " paris " });
};
