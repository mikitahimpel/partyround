import { Schema } from "effect"

export const QuizQuestion = Schema.Struct({
  id: Schema.String,
  question: Schema.String,
  options: Schema.Array(Schema.String),
  correctOptionIndex: Schema.Number,
  round: Schema.Number,
  timeLimit: Schema.optional(Schema.Number),
})
export type QuizQuestion = typeof QuizQuestion.Type

export const QuizAnswer = Schema.Struct({
  questionId: Schema.String,
  userId: Schema.String,
  selectedOptionIndex: Schema.Number,
  answeredAt: Schema.Number,
})
export type QuizAnswer = typeof QuizAnswer.Type

export const QuizScore = Schema.Struct({
  userId: Schema.String,
  score: Schema.Number,
  correctCount: Schema.Number,
  totalCount: Schema.Number,
})
export type QuizScore = typeof QuizScore.Type
