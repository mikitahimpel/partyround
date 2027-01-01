import { Schema } from "effect";
import {
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizTeam,
  type QuizAnswer,
  type QuizQuestion,
} from "@partyround/schema";
import { Earlier, type QuizState } from "./schema";

const Teams = Schema.Array(QuizTeam);
const Questions = Schema.Array(PublicQuizQuestion);
const Answers = Schema.Array(PublicQuizAnswer);

export const BoardView = Schema.Struct({
  chooser: Schema.String,
  played: Schema.Array(Schema.String),
});
export type BoardView = typeof BoardView.Type;

/** What the table learns when a question closes: its answer and why. */
export const RevealView = Schema.Struct({
  questionId: Schema.String,
  /** Option ids for a choice question, the accepted spellings for a typed one. */
  accepted: Schema.Array(Schema.String),
  explanation: Schema.optional(Schema.String),
});
export type RevealView = typeof RevealView.Type;

export const QuizView = Schema.TaggedUnion({
  Planning: { round: Schema.Number, teams: Teams, earlier: Schema.optional(Earlier) },
  Choosing: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: BoardView,
    earlier: Schema.optional(Earlier),
  },
  Answering: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
    board: Schema.optional(BoardView),
    earlier: Schema.optional(Earlier),
  },
  Revealed: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
    board: Schema.optional(BoardView),
    reveal: RevealView,
    earlier: Schema.optional(Earlier),
    heldUntil: Schema.optional(Schema.Number),
  },
  RoundOver: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: Schema.optional(BoardView),
    earlier: Schema.optional(Earlier),
    heldUntil: Schema.optional(Schema.Number),
  },
});
export type QuizView = typeof QuizView.Type;

type Viewer = string | undefined;

// An explanation usually names the answer, so it travels with the answer, in the reveal.
export const toPublicQuestion = (question: QuizQuestion): PublicQuizQuestion => {
  const {
    correctAnswers: _correctAnswers,
    explanation: _explanation,
    ...publicQuestion
  } = question;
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
type Revealed = Extract<QuizState, { _tag: "Revealed" }>;

// Every question's answer is shown when it closes, so closed questions count on the scoreboard
// while the next one is open; only the open question's answers stay hidden.
const answerWhileOpen = (state: Answering | Revealed, answer: QuizAnswer, viewer: Viewer) => {
  const openId = state.questions[state.index]?.id;
  return answer.questionId === openId ? hiddenAnswer(answer, viewer) : scoredAnswer(answer, viewer);
};

const answeringView = (state: Answering, viewer: Viewer): QuizView => {
  const questions = state.questions.map(toPublicQuestion);
  const answers = state.answers.map((answer) => answerWhileOpen(state, answer, viewer));
  return { ...state, questions, answers };
};

const revealOf = (question: QuizQuestion | undefined): RevealView => {
  const explanation = question?.explanation;
  return {
    questionId: question?.id ?? "",
    accepted: question?.correctAnswers ?? [],
    ...(explanation === undefined ? {} : { explanation }),
  };
};

// The closed question is shown whole: its answer, its explanation, and what every side answered
// and scored. Other questions stay as they were while it was open.
const revealedView = (state: Revealed, viewer: Viewer): QuizView => {
  const closed = state.questions[state.index];
  const questions = state.questions.map(toPublicQuestion);
  const answers = state.answers.map((answer) =>
    answer.questionId === closed?.id ? answer : answerWhileOpen(state, answer, viewer),
  );
  return { ...state, questions, answers, reveal: revealOf(closed) };
};

const project = (state: QuizState, viewer: Viewer): QuizView => {
  if (state._tag === "Planning") return state;
  if (state._tag === "Answering") return answeringView(state, viewer);
  if (state._tag === "Revealed") return revealedView(state, viewer);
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
