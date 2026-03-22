import { Schema } from "effect";

export const QuizUIElement = Schema.Union(
  Schema.Struct({
    type: Schema.Literal("question-card"),
    props: Schema.Struct({
      questionText: Schema.String,
      questionNumber: Schema.Number,
      totalQuestions: Schema.Number,
      difficulty: Schema.Literal("easy", "medium", "hard", "mixed"),
      timeLimit: Schema.optional(Schema.Number),
      points: Schema.optional(Schema.Number),
      explanation: Schema.optional(Schema.String),
    }),
    children: Schema.Array(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("single-select"),
    props: Schema.Struct({
      options: Schema.Array(
        Schema.Struct({
          id: Schema.String,
          label: Schema.String,
        }),
      ),
    }),
    children: Schema.Array(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("multi-select"),
    props: Schema.Struct({
      options: Schema.Array(
        Schema.Struct({
          id: Schema.String,
          label: Schema.String,
        }),
      ),
      minSelect: Schema.optional(Schema.Number),
      maxSelect: Schema.optional(Schema.Number),
    }),
    children: Schema.Array(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("text-input"),
    props: Schema.Struct({
      placeholder: Schema.optional(Schema.String),
      maxLength: Schema.optional(Schema.Number),
      caseSensitive: Schema.optional(Schema.Boolean),
    }),
    children: Schema.Array(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("image"),
    props: Schema.Struct({
      url: Schema.String,
      alt: Schema.String,
    }),
    children: Schema.Array(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("hint"),
    props: Schema.Struct({
      text: Schema.String,
    }),
    children: Schema.Array(Schema.String),
  }),
);
export type QuizUIElement = typeof QuizUIElement.Type;

export const QuizUISpec = Schema.Struct({
  root: Schema.String,
  elements: Schema.Record({ key: Schema.String, value: QuizUIElement }),
});
export type QuizUISpec = typeof QuizUISpec.Type;
