import { Schema } from "effect";
import { ImageRef } from "./image";

export const QuizDifficulty = Schema.Literals(["easy", "medium", "hard", "mixed"]);
export type QuizDifficulty = typeof QuizDifficulty.Type;

export const QuizCategory = Schema.Literals([
  "geography",
  "history",
  "science",
  "nature",
  "sports",
  "entertainment",
  "art",
  "literature",
  "music",
  "technology",
  "economy",
  "politics",
  "persons",
  "food",
  "languages",
  "general",
]);
export type QuizCategory = typeof QuizCategory.Type;

export const QuizTeamMode = Schema.Literals(["ffa", "teams"]);
export type QuizTeamMode = typeof QuizTeamMode.Type;

export const QuizControlType = Schema.Literals(["single-select", "multi-select", "text-input"]);
export type QuizControlType = typeof QuizControlType.Type;

export const QuizOption = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  image: Schema.optional(ImageRef),
});
export type QuizOption = typeof QuizOption.Type;

export const QuizQuestion = Schema.Struct({
  id: Schema.String,
  question: Schema.String,
  image: Schema.optional(ImageRef),
  controlType: QuizControlType,
  options: Schema.Array(QuizOption),
  correctAnswers: Schema.Array(Schema.String),
  difficulty: QuizDifficulty,
  category: Schema.optional(Schema.String),
  round: Schema.optional(Schema.Number),
  position: Schema.optional(Schema.Number),
  explanation: Schema.optional(Schema.String),
  timeLimit: Schema.optional(Schema.Number),
  points: Schema.optional(Schema.Number),
});
export type QuizQuestion = typeof QuizQuestion.Type;

export const PublicQuizQuestion = Schema.Struct({
  id: Schema.String,
  question: Schema.String,
  image: Schema.optional(ImageRef),
  controlType: QuizControlType,
  options: Schema.Array(QuizOption),
  difficulty: QuizDifficulty,
  category: Schema.optional(Schema.String),
  round: Schema.optional(Schema.Number),
  position: Schema.optional(Schema.Number),
  explanation: Schema.optional(Schema.String),
  timeLimit: Schema.optional(Schema.Number),
  points: Schema.optional(Schema.Number),
});
export type PublicQuizQuestion = typeof PublicQuizQuestion.Type;

export const QuizConfig = Schema.Struct({
  primaryTheme: Schema.String,
  secondaryTheme: Schema.optional(Schema.String),
  category: QuizCategory,
  difficulty: QuizDifficulty,
  teamMode: QuizTeamMode,
  questionCount: Schema.Number,
  defaultTimeLimit: Schema.optional(Schema.Number),
});
export type QuizConfig = typeof QuizConfig.Type;

export const QuizTeam = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  playerIds: Schema.Array(Schema.String),
});
export type QuizTeam = typeof QuizTeam.Type;

export const QuizAnswer = Schema.Struct({
  questionId: Schema.String,
  userId: Schema.String,
  selectedOptionIds: Schema.Array(Schema.String),
  textAnswer: Schema.optional(Schema.String),
  answeredAt: Schema.Number,
  isCorrect: Schema.Boolean,
  points: Schema.Number,
});
export type QuizAnswer = typeof QuizAnswer.Type;

export const PublicQuizAnswer = Schema.Struct({
  questionId: Schema.String,
  userId: Schema.String,
  selectedOptionIds: Schema.optional(Schema.Array(Schema.String)),
  textAnswer: Schema.optional(Schema.String),
  answeredAt: Schema.Number,
  isCorrect: Schema.optional(Schema.Boolean),
  points: Schema.optional(Schema.Number),
});
export type PublicQuizAnswer = typeof PublicQuizAnswer.Type;

export const QuizScore = Schema.Struct({
  entityId: Schema.String,
  entityType: Schema.Literals(["player", "team"]),
  score: Schema.Number,
  correctCount: Schema.Number,
  totalCount: Schema.Number,
});
export type QuizScore = typeof QuizScore.Type;

export const QuizGeneratedSpec = Schema.Struct({
  questions: Schema.Array(QuizQuestion),
  coverImagePrompt: Schema.optional(Schema.String),
});
export type QuizGeneratedSpec = typeof QuizGeneratedSpec.Type;
