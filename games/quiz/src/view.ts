import { Schema } from "effect";
import {
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizTeam,
  type QuizAnswer,
  type QuizQuestion,
} from "@partyround/schema";
import { Earlier, type Played, type QuizState } from "./schema";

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

/**
 * A question already shown, as anyone may look back at it: its answer, its explanation, and who
 * got it right for how many points. What a player chose stays theirs.
 */
export const ReviewItem = Schema.Struct({
  round: Schema.Number,
  question: PublicQuizQuestion,
  accepted: Schema.Array(Schema.String),
  explanation: Schema.optional(Schema.String),
  answers: Answers,
});
export type ReviewItem = typeof ReviewItem.Type;

/** Every question shown in this game, in the order they were played. */
const Review = Schema.Array(ReviewItem);

export const QuizView = Schema.TaggedUnion({
  Planning: {
    round: Schema.Number,
    teams: Teams,
    earlier: Schema.optional(Earlier),
    review: Schema.optional(Review),
  },
  Choosing: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: BoardView,
    earlier: Schema.optional(Earlier),
    review: Schema.optional(Review),
  },
  Answering: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
    board: Schema.optional(BoardView),
    earlier: Schema.optional(Earlier),
    review: Schema.optional(Review),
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
    review: Schema.optional(Review),
    heldUntil: Schema.optional(Schema.Number),
  },
  RoundOver: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: Schema.optional(BoardView),
    earlier: Schema.optional(Earlier),
    review: Schema.optional(Review),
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
  const { history, ...phase } = state;
  const questions = state.questions.map(toPublicQuestion);
  const answers = state.answers.map((answer) => answerWhileOpen(state, answer, viewer));
  return { ...phase, questions, answers, review: reviewOf(history, viewer) };
};

const reviewItemOf = (played: Played, viewer: Viewer): ReviewItem => {
  const { explanation } = played.question;
  return {
    round: played.round,
    question: toPublicQuestion(played.question),
    accepted: played.question.correctAnswers,
    ...(explanation === undefined ? {} : { explanation }),
    answers: played.answers.map((answer) => scoredAnswer(answer, viewer)),
  };
};

// Only questions already shown are kept, so the review never holds an answer still to come.
const reviewOf = (history: ReadonlyArray<Played> | undefined, viewer: Viewer) =>
  (history ?? []).map((played) => reviewItemOf(played, viewer));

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
  const { history, ...phase } = state;
  const closed = state.questions[state.index];
  const questions = state.questions.map(toPublicQuestion);
  const answers = state.answers.map((answer) =>
    answer.questionId === closed?.id ? answer : answerWhileOpen(state, answer, viewer),
  );
  const review = reviewOf(history, viewer);
  return { ...phase, questions, answers, reveal: revealOf(closed), review };
};

const project = (state: QuizState, viewer: Viewer): QuizView => {
  if (state._tag === "Answering") return answeringView(state, viewer);
  if (state._tag === "Revealed") return revealedView(state, viewer);
  if (state._tag === "Planning") {
    const { history, ...phase } = state;
    return { ...phase, review: reviewOf(history, viewer) };
  }
  const { history, ...phase } = state;
  const questions = state.questions.map(toPublicQuestion);
  const review = reviewOf(history, viewer);
  if (phase._tag === "Choosing") {
    const answers = phase.answers.map((answer) => scoredAnswer(answer, viewer));
    return { ...phase, questions, answers, review };
  }
  return { ...phase, questions, review };
};

export const projectPlayer = (state: QuizState, playerId: string): QuizView =>
  project(state, playerId);

export const projectDisplay = (state: QuizState): QuizView => project(state, undefined);
