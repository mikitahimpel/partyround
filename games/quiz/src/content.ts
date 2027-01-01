import { Array as Arr, Order, Schema } from "effect";
import { defineContent, type ContentQuestion } from "@partyround/game-sdk";
import { ImageInput, ImageRef, QuizControlType, QuizDifficulty } from "@partyround/schema";
import type { QuizAction } from "./schema";

// The quiz runs one `Configure` of at most this many questions, so a pack holds no more.
export const MAX_PACK_QUESTIONS = 50;
const ID_MAX_LENGTH = 64;
const QUESTION_MAX_LENGTH = 300;
const LABEL_MAX_LENGTH = 120;
const EXPLANATION_MAX_LENGTH = 500;
// A theme heads a topic-grid column, so it stays short enough for a TV square.
const CATEGORY_MAX_LENGTH = 40;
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

type QuestionShape = {
  readonly controlType: typeof QuizControlType.Type;
  readonly options: ReadonlyArray<{ readonly id: string; readonly image?: unknown }>;
  readonly correctAnswers: ReadonlyArray<string>;
};

type FilterIssue = Schema.FilterIssue;

const hasDuplicates = (values: ReadonlyArray<string>) => new Set(values).size !== values.length;

const choiceIssues = (question: QuestionShape): ReadonlyArray<FilterIssue> => {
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

const textIssues = (question: QuestionShape): ReadonlyArray<FilterIssue> =>
  question.options.length === 0
    ? []
    : [{ path: ["options"], issue: "A text question has no options" }];

const questionIssues = (question: QuestionShape) =>
  question.controlType === "text-input" ? textIssues(question) : choiceIssues(question);

const distinctQuestionIds = (questions: ReadonlyArray<{ readonly id: string }>) =>
  !hasDuplicates(questions.map((question) => question.id)) || "Question ids must differ";

// One shape for stored packs (pictures are `ImageRef`s) and for authored ones (a picture may
// still be a `{ generate }` request the server resolves before saving).
const makePackSchemas = <Image extends Schema.Top>(image: Image) => {
  const option = Schema.Struct({
    id: text(ID_MAX_LENGTH),
    label: text(LABEL_MAX_LENGTH),
    image: Schema.optional(image),
  });
  const fields = Schema.Struct({
    id: text(ID_MAX_LENGTH),
    question: text(QUESTION_MAX_LENGTH),
    image: Schema.optional(image),
    controlType: QuizControlType,
    options: Schema.Array(option).check(Schema.isMaxLength(MAX_OPTIONS)),
    correctAnswers: Schema.Array(text(LABEL_MAX_LENGTH)).check(
      Schema.isMinLength(1),
      Schema.isMaxLength(MAX_TEXT_ANSWERS),
    ),
    difficulty: QuizDifficulty,
    category: Schema.optional(text(CATEGORY_MAX_LENGTH)),
    round: Schema.optional(between(1, MAX_ROUND)),
    explanation: Schema.optional(text(EXPLANATION_MAX_LENGTH)),
    timeLimit: Schema.optional(between(MIN_TIME_LIMIT_SECONDS, MAX_TIME_LIMIT_SECONDS)),
    points: Schema.optional(between(0, MAX_POINTS)),
  });
  const question = fields.check(Schema.makeFilter(questionIssues));
  const content = Schema.Struct({
    questions: Schema.Array(question).check(
      Schema.isMinLength(1),
      Schema.isMaxLength(MAX_PACK_QUESTIONS),
      Schema.makeFilter(distinctQuestionIds),
    ),
  });
  return { option, fields, question, content };
};

const stored = makePackSchemas(ImageRef);

export const PackOption = stored.option;
export type PackOption = typeof PackOption.Type;

// The question without its cross-field checks, for property tests that derive valid questions.
export const PackQuestionFields = stored.fields;

export const PackQuestion = stored.question;
export type PackQuestion = typeof PackQuestion.Type;

export const QuizPackContent = stored.content;
export type QuizPackContent = typeof QuizPackContent.Type;

export const QuizPackInput = makePackSchemas(ImageInput).content;

export const QuizRoundSettings = Schema.Struct({
  topicGrid: Schema.optional(Schema.Boolean).annotate({
    description:
      "Play the round as a topic grid (RU «Сетка тем»): teams take turns picking a theme and " +
      "a price on their phones",
  }),
});
export type QuizRoundSettings = typeof QuizRoundSettings.Type;

const FIRST_ROUND = 1;

const roundOf = (question: PackQuestion) => question.round ?? FIRST_ROUND;
const byRound = Order.mapInput(Order.Number, roundOf);

// Rounds group questions for the author; the room plays them in one run, round by round.
export const toConfigure = (
  content: QuizPackContent,
  settings: QuizRoundSettings = {},
): ReadonlyArray<QuizAction> => [
  {
    _tag: "Configure",
    questions: Arr.sort(content.questions, byRound),
    ...(settings.topicGrid === true ? { board: true } : {}),
  },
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
- category (optional, at most ${CATEGORY_MAX_LENGTH} characters): the question's theme, such as
  "Cinema". A topic-grid round shows one column per theme; keep the theme out of the question text.
- points (optional, 0–${MAX_POINTS}): what a correct answer scores, 10 if left out.
- explanation (optional): one line shown after the answer.
- image (optional, on a question or on any option of a choice question): a picture shown with
  it on the phones and the TV, as { imageId, alt } from upload_image or { generate: "<prompt>",
  alt } to have one drawn. Picture options suit "which flag / which painting" questions; keep
  the label as the answer text. Pictures are optional: every question still reads without one.
Write everything in the pack's language. Avoid trick questions and answers that age fast.

Topic-grid rounds («Сетка тем», round setting topicGrid: true): the questions of one pack
round lay out as a grid, theme × price, and teams take turns picking a square. For a topic grid,
give every question a category and points, with the same prices in every theme: for example 4–6 themes × 5 questions at
100–500, and a second round at 200–1000.`;

// The labels of the right options, or the first accepted spelling of a typed answer.
const answerOf = (question: PackQuestion) =>
  question.controlType === "text-input"
    ? (question.correctAnswers[0] ?? "")
    : question.options
        .filter((option) => question.correctAnswers.includes(option.id))
        .map((option) => option.label)
        .join(", ");

export const questionsOf = (content: QuizPackContent): ReadonlyArray<ContentQuestion> =>
  content.questions.map((question) => ({
    question: question.question,
    answer: answerOf(question),
    theme: question.category,
  }));

export const QuizContent = defineContent({
  id: "quiz",
  content: QuizPackContent,
  input: QuizPackInput,
  settings: QuizRoundSettings,
  authoringGuide,
  toConfigure,
  summarize: (content) => ({ count: content.questions.length, unit: "questions" }),
  questionsOf,
});
