import { Result, Schema } from "effect";
import {
  MAX_PACK_QUESTIONS,
  PackQuestion,
  QuizPackContent,
  type PackQuestion as Question,
} from "@partyround/game-quiz";
import { QuizControlType, QuizDifficulty } from "@partyround/schema";
import { foldText, type PlanGame } from "./plan-game";
import { describeProblems } from "./question-checks";

// Choice questions hold at most eight options; their ids are letters, as in the editor.
const OPTION_IDS = ["a", "b", "c", "d", "e", "f", "g", "h"];
const DEFAULT_QUESTIONS = 12;
const MIN_QUESTIONS = 5;
// Below the game's limit of 50: a longer quiz is a long answer to wait for.
const MAX_QUESTIONS = Math.min(30, MAX_PACK_QUESTIONS);

const QuestionSpec = Schema.Struct({
  question: Schema.String,
  controlType: QuizControlType,
  options: Schema.Array(Schema.String),
  answers: Schema.Array(Schema.String),
  difficulty: QuizDifficulty,
  explanation: Schema.optional(Schema.String),
});
type QuestionSpec = typeof QuestionSpec.Type;

const QuizPlanSpec = Schema.Struct({ questions: Schema.Array(QuestionSpec) });
type QuizPlanSpec = typeof QuizPlanSpec.Type;

const decodeQuestion = Schema.decodeUnknownResult(PackQuestion);

const isText = (spec: { readonly controlType: QuizControlType }) =>
  spec.controlType === "text-input";

const optionsOf = (spec: QuestionSpec) =>
  isText(spec)
    ? []
    : spec.options.slice(0, OPTION_IDS.length).map((label, index) => ({
        id: OPTION_IDS[index] ?? `o${index}`,
        label: label.trim(),
      }));

// The model names correct answers by their label; the pack refers to them by option id.
const correctAnswersOf = (spec: QuestionSpec, options: ReturnType<typeof optionsOf>) => {
  if (isText(spec)) return spec.answers.map((answer) => answer.trim());
  const wanted = new Set(spec.answers.map(foldText));
  return options.filter((option) => wanted.has(foldText(option.label))).map((option) => option.id);
};

const explanationOf = (spec: QuestionSpec) => {
  const explanation = spec.explanation?.trim() ?? "";
  return explanation === "" ? {} : { explanation };
};

const pictureOf = (spec: QuestionSpec, previous: QuizPackContent | undefined) => {
  const same = previous?.questions.find(
    (question) => foldText(question.question) === foldText(spec.question),
  );
  return same?.image === undefined ? {} : { image: same.image };
};

const questionOf = (spec: QuestionSpec, id: string, previous: QuizPackContent | undefined) => {
  const options = optionsOf(spec);
  return {
    id,
    question: spec.question.trim(),
    controlType: spec.controlType,
    options,
    correctAnswers: correctAnswersOf(spec, options),
    difficulty: spec.difficulty,
    ...explanationOf(spec),
    ...pictureOf(spec, previous),
  };
};

// A question that breaks the game's rules is dropped; ids are numbered after the drop.
const usableQuestions = (specs: ReadonlyArray<QuestionSpec>, previous?: QuizPackContent) =>
  specs
    .map((spec) => decodeQuestion(questionOf(spec, "draft", previous)))
    .flatMap((decoded) => (Result.isSuccess(decoded) ? [decoded.success] : []))
    .slice(0, MAX_PACK_QUESTIONS)
    .map((question, index) => ({ ...question, id: `q${index + 1}` }));

const labelOf = (question: Question, id: string) =>
  question.options.find((option) => option.id === id)?.label ?? id;

const describeQuestion = (question: Question): QuestionSpec => ({
  question: question.question,
  controlType: question.controlType,
  options: question.options.map((option) => option.label),
  answers: isText(question)
    ? question.correctAnswers
    : question.correctAnswers.map((id) => labelOf(question, id)),
  difficulty: question.difficulty,
  ...(question.explanation === undefined ? {} : { explanation: question.explanation }),
});

export const quizPlan: PlanGame<QuizPlanSpec, QuizPackContent> = {
  spec: QuizPlanSpec,
  content: QuizPackContent,
  fields: [
    "content.questions: a list; each question has",
    '  question: one clear sentence; controlType: "single-select" (one correct option),',
    '  "multi-select" (two or more correct options) or "text-input" (players type the answer);',
    "  options: 2-8 short answer labels for a choice question, none for text-input;",
    "  answers: the correct options' labels exactly as written in options, or for text-input",
    '  the accepted spellings; difficulty: "easy", "medium" or "hard";',
    "  explanation (optional): one line shown after the answer.",
  ].join("\n"),
  size:
    `Write ${DEFAULT_QUESTIONS} questions unless the host wants another length, never fewer ` +
    `than ${MIN_QUESTIONS} or more than ${MAX_QUESTIONS}. Mostly single-select, easiest first.`,
  describe: (content) => ({ questions: content.questions.map(describeQuestion) }),
  problems: (spec) =>
    describeProblems(
      spec.questions.map((question) => ({
        question: question.question,
        answers: question.answers,
        options: isText(question) ? [] : question.options,
      })),
    ),
  assemble: (spec, _frame, previous) => ({
    questions: usableQuestions(spec.questions, previous),
  }),
};
