import { ANSWER_HOLD_MS, RESULTS_HOLD_MS } from "@partyround/game-sdk";
import { projectQuizClient, type QuizModel } from "@partyround/game-quiz";
import type { PublicQuizAnswer, PublicQuizQuestion, QuizTeam } from "@partyround/schema";
import { PREVIEW_VIEWER, previewSeats } from "./preview-players";

// A fixed clock keeps the screenshots identical between runs.
const ANSWERED_AT = 1_767_000_000_000;
// Held moments count down from when the preview loads, so the ring shows running.
const LOADED_AT = Date.now();

const questions: ReadonlyArray<PublicQuizQuestion> = [
  {
    id: "q1",
    question: "Which planet has the shortest day in the solar system?",
    controlType: "single-select",
    options: [
      { id: "a", label: "Jupiter" },
      { id: "b", label: "Mercury" },
      { id: "c", label: "Saturn" },
      { id: "d", label: "Earth" },
    ],
    difficulty: "easy",
    points: 10,
    position: 0,
  },
  {
    id: "q2",
    question: "Which of these are caused by gravity between massive bodies?",
    controlType: "multi-select",
    options: [
      { id: "a", label: "Gravitational lensing of distant starlight" },
      { id: "b", label: "Magnetic field reversals in stellar cores" },
      { id: "c", label: "Tidal locking of moons" },
      { id: "d", label: "Ocean tides on Earth" },
    ],
    difficulty: "medium",
    points: 20,
    position: 1,
  },
  {
    id: "q3",
    question: "Name the spacecraft that carried the Golden Record.",
    controlType: "text-input",
    options: [],
    difficulty: "hard",
    points: 30,
    position: 2,
  },
];

const answer = (
  questionId: string,
  userId: string,
  isCorrect: boolean,
  points: number,
): PublicQuizAnswer => ({ questionId, userId, answeredAt: ANSWERED_AT, isCorrect, points });

const pendingAnswers: ReadonlyArray<PublicQuizAnswer> = ["bob", "cara", "eli"].map((userId) => ({
  questionId: "q1",
  userId,
  answeredAt: ANSWERED_AT,
}));

const ownAnswer: PublicQuizAnswer = {
  questionId: "q1",
  userId: PREVIEW_VIEWER,
  answeredAt: ANSWERED_AT,
  selectedOptionIds: ["a"],
};

const SCORES: ReadonlyArray<readonly [string, ReadonlyArray<boolean>]> = [
  ["alice", [true, true, false]],
  ["bob", [true, false, true]],
  ["cara", [true, true, true]],
  ["dan", [false, false, false]],
  ["eli", [true, false, false]],
  ["fox", [false, true, false]],
];

const scoredAnswers: ReadonlyArray<PublicQuizAnswer> = SCORES.flatMap(([userId, results]) =>
  results.map((isCorrect, index) => {
    const question = questions[index];
    return answer(question.id, userId, isCorrect, isCorrect ? (question.points ?? 0) : 0);
  }),
);

const teams: ReadonlyArray<QuizTeam> = [
  { id: "t1", name: "Comets", playerIds: ["alice", "cara", "eli"] },
  { id: "t2", name: "Nebulas", playerIds: ["bob", "dan", "fox"] },
];

const context = { viewer: PREVIEW_VIEWER, seats: previewSeats };

export const quizPlanning: QuizModel = projectQuizClient(
  { _tag: "Planning", round: 1, teams: [] },
  context,
);

export const quizAnswering: QuizModel = projectQuizClient(
  { _tag: "Answering", round: 1, teams: [], questions, answers: pendingAnswers, index: 0 },
  context,
);

export const quizAnswered: QuizModel = projectQuizClient(
  {
    _tag: "Answering",
    round: 1,
    teams: [],
    questions,
    answers: [...pendingAnswers, ownAnswer],
    index: 0,
  },
  context,
);

export const quizMultiSelect: QuizModel = projectQuizClient(
  { _tag: "Answering", round: 1, teams: [], questions, answers: [], index: 1 },
  context,
);

export const quizTextInput: QuizModel = projectQuizClient(
  { _tag: "Answering", round: 1, teams: [], questions, answers: [], index: 2 },
  context,
);

export const quizRoundOver: QuizModel = projectQuizClient(
  { _tag: "RoundOver", round: 1, teams: [], questions, answers: scoredAnswers },
  context,
);

const reveal = {
  questionId: "q1",
  accepted: ["b"],
  explanation: "A day on Jupiter lasts under ten hours.",
};

/** The first question's answer just shown; the host's Next still counts down. */
export const quizRevealedHeld: QuizModel = projectQuizClient(
  {
    _tag: "Revealed",
    round: 1,
    teams: [],
    questions,
    answers: scoredAnswers.filter((scored) => scored.questionId === "q1"),
    index: 0,
    reveal,
    heldUntil: LOADED_AT + ANSWER_HOLD_MS,
  },
  context,
);

/** The round's results just up; the host's Next round still counts down. */
export const quizRoundOverHeld: QuizModel = projectQuizClient(
  {
    _tag: "RoundOver",
    round: 1,
    teams: [],
    questions,
    answers: scoredAnswers,
    heldUntil: LOADED_AT + RESULTS_HOLD_MS,
  },
  context,
);

export const quizTeamsRoundOver: QuizModel = projectQuizClient(
  { _tag: "RoundOver", round: 1, teams, questions, answers: scoredAnswers },
  context,
);
