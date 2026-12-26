import { Array as Arr, Order, Schema } from "effect";
import { defineContent } from "@partyround/game-core";
import { QuizControlType, QuizDifficulty } from "@partyround/schema";
import type { QuizAction } from "./schema";

// The quiz runs one `Configure` of at most this many questions, so a pack holds no more.
export const MAX_PACK_QUESTIONS = 50;
const ID_MAX_LENGTH = 64;
const QUESTION_MAX_LENGTH = 300;
const LABEL_MAX_LENGTH = 120;
const EXPLANATION_MAX_LENGTH = 500;
const MIN_CHOICE_OPTIONS = 2;
const MAX_OPTIONS = 8;
const MAX_TEXT_ANSWERS = 8;
const MAX_ROUND = 20;
const MIN_TIME_LIMIT_SECONDS = 5;
const MAX_TIME_LIMIT_SECONDS = 300;
const MAX_POINTS = 1_000;

const text = (maximum: number) =>
  Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(maximum));

const between = (minimum: number, maximum: number) =>
  Schema.Int.check(Schema.isBetween({ minimum, maximum }));

export const PackOption = Schema.Struct({ id: text(ID_MAX_LENGTH), label: text(LABEL_MAX_LENGTH) });

export const PackQuestionFields = Schema.Struct({
  id: text(ID_MAX_LENGTH),
  question: text(QUESTION_MAX_LENGTH),
  controlType: QuizControlType,
  options: Schema.Array(PackOption).check(Schema.isMaxLength(MAX_OPTIONS)),
  correctAnswers: Schema.Array(text(LABEL_MAX_LENGTH)).check(
    Schema.isMinLength(1),
    Schema.isMaxLength(MAX_TEXT_ANSWERS),
  ),
  difficulty: QuizDifficulty,
  round: Schema.optional(between(1, MAX_ROUND)),
  explanation: Schema.optional(text(EXPLANATION_MAX_LENGTH)),
  timeLimit: Schema.optional(between(MIN_TIME_LIMIT_SECONDS, MAX_TIME_LIMIT_SECONDS)),
  points: Schema.optional(between(0, MAX_POINTS)),
});
type PackQuestionFields = typeof PackQuestionFields.Type;

type FilterIssue = Schema.FilterIssue;

const hasDuplicates = (values: ReadonlyArray<string>) => new Set(values).size !== values.length;

const choiceIssues = (question: PackQuestionFields): ReadonlyArray<FilterIssue> => {
  const optionIds = question.options.map((option) => option.id);
  const issues: Array<FilterIssue> = [];
  if (question.options.length < MIN_CHOICE_OPTIONS) {
    const issue = `A choice question needs ${MIN_CHOICE_OPTIONS} or more options`;
    issues.push({ path: ["options"], issue });
  }
  if (hasDuplicates(optionIds)) issues.push({ path: ["options"], issue: "Option ids must differ" });
  question.correctAnswers.forEach((answer, index) => {
    if (optionIds.includes(answer)) return;
    issues.push({ path: ["correctAnswers", index], issue: `"${answer}" is not an option id` });
  });
  if (question.controlType === "single-select" && question.correctAnswers.length !== 1) {
    issues.push({ path: ["correctAnswers"], issue: "A single-select question has one answer" });
  }
  return issues;
};

const textIssues = (question: PackQuestionFields): ReadonlyArray<FilterIssue> =>
  question.options.length === 0
    ? []
    : [{ path: ["options"], issue: "A text question has no options" }];

const questionIssues = (question: PackQuestionFields) =>
  question.controlType === "text-input" ? textIssues(question) : choiceIssues(question);

export const PackQuestion = PackQuestionFields.check(Schema.makeFilter(questionIssues));
export type PackQuestion = typeof PackQuestion.Type;

const distinctQuestionIds = (questions: ReadonlyArray<PackQuestion>) =>
  !hasDuplicates(questions.map((question) => question.id)) || "Question ids must differ";

export const QuizPackContent = Schema.Struct({
  questions: Schema.Array(PackQuestion).check(
    Schema.isMinLength(1),
    Schema.isMaxLength(MAX_PACK_QUESTIONS),
    Schema.makeFilter(distinctQuestionIds),
  ),
});
export type QuizPackContent = typeof QuizPackContent.Type;

export const QuizRoundSettings = Schema.Struct({});
export type QuizRoundSettings = typeof QuizRoundSettings.Type;

const FIRST_ROUND = 1;

const roundOf = (question: PackQuestion) => question.round ?? FIRST_ROUND;
const byRound = Order.mapInput(Order.Number, roundOf);

// Rounds group questions for the author; the room plays them in one run, round by round.
export const toConfigure = (content: QuizPackContent): ReadonlyArray<QuizAction> => [
  { _tag: "Configure", questions: Arr.sort(content.questions, byRound) },
];

export const authoringGuide = `Quiz: players answer questions on their phones; correct answers
score points (10 by default) and the fastest team or player wins.

A quiz pack is 1–${MAX_PACK_QUESTIONS} questions; 10–20 makes a good evening game.
Each question has:
- question: one clear sentence, at most ${QUESTION_MAX_LENGTH} characters.
- controlType: "single-select" (exactly one correct option), "multi-select" (one or more
  correct options) or "text-input" (players type; any listed answer counts, ignoring case).
- options: ${MIN_CHOICE_OPTIONS}–${MAX_OPTIONS} short labels with ids for choice questions, none for
  text questions.
- correctAnswers: option ids for choice questions, accepted spellings for text questions.
- difficulty: easy, medium, hard or mixed. Mix them, easiest first.
- round (optional, 1–${MAX_ROUND}): groups questions into rounds; rounds play in order.
- explanation (optional): one line shown after the answer.
Write everything in the pack's language. Avoid trick questions and answers that age fast.`;

export const QuizContent = defineContent({
  id: "quiz",
  content: QuizPackContent,
  settings: QuizRoundSettings,
  authoringGuide,
  toConfigure,
  summarize: (content) => ({ count: content.questions.length, unit: "questions" }),
});
