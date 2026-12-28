import { Schema } from "effect";
import { QuizDifficulty } from "@partyround/schema";
import { boundedInt, boundedText } from "@partyround/protocol-http";

const ID_MAX = 100;
const LABEL_MAX = 300;
const QUESTION_MAX = 1_000;
const EXPLANATION_MAX = 2_000;
const MAX_OPTIONS = 12;
const MAX_ROUND = 100;
const MAX_POINTS = 1_000;
const MIN_TIME_LIMIT = 5;
const MAX_TIME_LIMIT = 600;

export const QuizOptionInput = Schema.Struct({
  id: boundedText(1, ID_MAX),
  label: boundedText(1, LABEL_MAX),
});

export const QuizQuestionInput = Schema.Struct({
  id: boundedText(1, ID_MAX),
  question: boundedText(1, QUESTION_MAX),
  controlType: Schema.Literals(["single-select", "multi-select", "text-input"]),
  options: Schema.Array(QuizOptionInput).check(Schema.isMaxLength(MAX_OPTIONS)),
  correctAnswers: Schema.Array(boundedText(1, LABEL_MAX)).check(Schema.isMaxLength(MAX_OPTIONS)),
  difficulty: QuizDifficulty,
  round: Schema.optional(boundedInt(0, MAX_ROUND)),
  position: Schema.optional(boundedInt(0, MAX_ROUND)),
  explanation: Schema.optional(boundedText(1, EXPLANATION_MAX)),
  timeLimit: Schema.optional(boundedInt(MIN_TIME_LIMIT, MAX_TIME_LIMIT)),
  points: Schema.optional(boundedInt(0, MAX_POINTS)),
});
export type QuizQuestionInput = typeof QuizQuestionInput.Type;
