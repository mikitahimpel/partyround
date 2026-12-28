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

export const QuizView = Schema.TaggedUnion({
  Planning: { round: Schema.Number, teams: Teams },
  Answering: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
  },
  RoundOver: { round: Schema.Number, teams: Teams, questions: Questions, answers: Answers },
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

const project = (state: QuizState, viewer: Viewer): QuizView => {
  if (state._tag === "Planning") return state;
  const questions = state.questions.map(toPublicQuestion);
  if (state._tag === "RoundOver") return { ...state, questions };
  const answers = state.answers.map((answer) => hiddenAnswer(answer, viewer));
  return { ...state, questions, answers };
};

export const projectPlayer = (state: QuizState, playerId: string): QuizView =>
  project(state, playerId);

export const projectDisplay = (state: QuizState): QuizView => project(state, undefined);
