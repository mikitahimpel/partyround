import { Result } from "effect";
import {
  ANSWER_HOLD_MS,
  RESULTS_HOLD_MS,
  type Actor,
  type GameContext,
} from "@partyround/game-sdk";
import type { QuizQuestion } from "@partyround/schema";
import { Quiz } from "./definition";
import type { QuizAction, QuizState } from "./schema";

export const PLAYERS = ["ana", "ben"] as const;
export const HOST = "ana";
export const NOW = 5_000;
/** Once an answer shown at NOW has been up for as long as it is held. */
export const AFTER_ANSWER_HOLD = NOW + ANSWER_HOLD_MS;
/** Once the results that came up when the host moved past that answer have been up too. */
export const AFTER_RESULTS_HOLD = AFTER_ANSWER_HOLD + RESULTS_HOLD_MS;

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
    explanation: "A comes first.",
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

export const applyOk = (
  state: QuizState,
  playerId: string,
  action: QuizAction,
  overrides: Partial<GameContext> = {},
) => Result.getOrThrow(apply(state, playerId, action, overrides)).state;

export const rejectionOf = (
  state: QuizState,
  playerId: string,
  action: QuizAction,
  overrides: Partial<GameContext> = {},
) => {
  const result = apply(state, playerId, action, overrides);
  return Result.isFailure(result) ? result.failure.reason : "Accepted";
};

export const planning = (): QuizState => Quiz.initial({}, context());

export const answering = (): QuizState =>
  applyOk(planning(), HOST, { _tag: "Configure", questions: QUESTIONS });

export const choosing = (): QuizState =>
  applyOk(planning(), HOST, { _tag: "Configure", questions: QUESTIONS, board: true });

export const answerAll = (state: QuizState, answer: QuizAction) =>
  PLAYERS.reduce((current, player) => applyOk(current, player, answer), state);

/** The host moves on from a shown answer once players have had their time to read it. */
export const nextQuestion = (state: QuizState) =>
  applyOk(state, HOST, { _tag: "NextQuestion" }, { now: AFTER_ANSWER_HOLD });

/** Both players answered the first question right; its answer is on show. */
export const revealed = (): QuizState =>
  answerAll(answering(), { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] });

/** The second question is open after the first was shown. */
export const onSecond = (): QuizState => nextQuestion(revealed());

export const roundOver = (): QuizState => {
  const second = answerAll(onSecond(), {
    _tag: "SubmitAnswer",
    questionId: "q2",
    textAnswer: " paris ",
  });
  return nextQuestion(second);
};
