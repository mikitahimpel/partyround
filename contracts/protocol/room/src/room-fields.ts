import { Schema } from "effect";
import { boundedInt, boundedText } from "@partyround/protocol-http";
import { QuizCategory, QuizDifficulty, QuizTeamMode, UiLocale } from "@partyround/schema";

const ROOM_NAME_MAX = 80;
const THEME_MAX = 120;
const MIN_QUESTIONS = 3;
const MAX_QUESTIONS = 30;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 20;
const MAX_ROUNDS = 20;
const MIN_TIMER_SECONDS = 5;
const MAX_ROOM_TIMER_SECONDS = 600;
const MAX_QUESTION_TIME_LIMIT = 300;

export const RoomName = boundedText(1, ROOM_NAME_MAX);

export const QuizConfigInput = Schema.Struct({
  primaryTheme: boundedText(1, THEME_MAX),
  secondaryTheme: Schema.optional(boundedText(1, THEME_MAX)),
  category: QuizCategory,
  difficulty: QuizDifficulty,
  teamMode: QuizTeamMode,
  questionCount: boundedInt(MIN_QUESTIONS, MAX_QUESTIONS),
  defaultTimeLimit: Schema.optional(boundedInt(MIN_TIMER_SECONDS, MAX_QUESTION_TIME_LIMIT)),
});
export type QuizConfigInput = typeof QuizConfigInput.Type;

export const RoomSettingsInput = Schema.Struct({
  maxPlayers: boundedInt(MIN_PLAYERS, MAX_PLAYERS),
  rounds: Schema.optional(boundedInt(1, MAX_ROUNDS)),
  timerSeconds: Schema.optional(boundedInt(MIN_TIMER_SECONDS, MAX_ROOM_TIMER_SECONDS)),
  teamMode: Schema.optional(QuizTeamMode),
  quizConfig: Schema.optional(QuizConfigInput),
  language: Schema.optional(UiLocale),
});
export type RoomSettingsInput = typeof RoomSettingsInput.Type;
