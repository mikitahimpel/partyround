import { Schema } from "effect";
import {
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizTeam,
  type QuizAnswer,
  type QuizQuestion,
} from "@partyround/schema";
import type { QuizState } from "./schema";

const Teams = Schema.Array(QuizTeam);
const Questions = Schema.Array(PublicQuizQuestion);
const Answers = Schema.Array(PublicQuizAnswer);

export const BoardView = Schema.Struct({
  chooser: Schema.String,
  played: Schema.Array(Schema.String),
});
export type BoardView = typeof BoardView.Type;

export const QuizView = Schema.TaggedUnion({
  Planning: { round: Schema.Number, teams: Teams },
  Choosing: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: BoardView,
  },
  Answering: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
    board: Schema.optional(BoardView),
  },
  RoundOver: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: Schema.optional(BoardView),
  },
});
export type QuizView = typeof QuizView.Type;

type Viewer = string | undefined;

export const toPublicQuestion = (question: QuizQuestion): PublicQuizQuestion => {
  const { correctAnswers: _correctAnswers, ...publicQuestion } = question;
  return publicQuestion;
};

const hiddenAnswer = (answer: QuizAnswer, viewer: Viewer): PublicQuizAnswer => {
  const summary = {
    questionId: answer.questionId,
    userId: answer.userId,
    answeredAt: answer.answeredAt,
  };
  if (viewer !== answer.userId) return summary;
  const text = answer.textAnswer === undefined ? {} : { textAnswer: answer.textAnswer };
  return { ...summary, selectedOptionIds: answer.selectedOptionIds, ...text };
};

// A closed board question counts on the scoreboard, but what each player chose stays theirs.
const scoredAnswer = (answer: QuizAnswer, viewer: Viewer): PublicQuizAnswer => ({
  ...hiddenAnswer(answer, viewer),
  isCorrect: answer.isCorrect,
  points: answer.points,
});

type Answering = Extract<QuizState, { _tag: "Answering" }>;

// A board's closed questions count on the scoreboard while the next one is open; a plain quiz
// keeps every answer hidden until the round ends.
const answeringView = (state: Answering, viewer: Viewer): QuizView => {
  const questions = state.questions.map(toPublicQuestion);
  const openId = state.questions[state.index]?.id;
  const isHidden = (answer: QuizAnswer) =>
    state.board === undefined || answer.questionId === openId;
  const answers = state.answers.map((answer) =>
    isHidden(answer) ? hiddenAnswer(answer, viewer) : scoredAnswer(answer, viewer),
  );
  return { ...state, questions, answers };
};

const project = (state: QuizState, viewer: Viewer): QuizView => {
  if (state._tag === "Planning") return state;
  if (state._tag === "Answering") return answeringView(state, viewer);
  const questions = state.questions.map(toPublicQuestion);
  if (state._tag === "Choosing") {
    const answers = state.answers.map((answer) => scoredAnswer(answer, viewer));
    return { ...state, questions, answers };
  }
  return { ...state, questions };
};

export const projectPlayer = (state: QuizState, playerId: string): QuizView =>
  project(state, playerId);

export const projectDisplay = (state: QuizState): QuizView => project(state, undefined);
