import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { Deck } from "@partyround/game-signal";
import { QuizQuestion } from "@partyround/schema";
import {
  ApiErrors,
  boundedText,
  Locale,
  STRICT_PARSE_OPTIONS,
  strictPayload,
} from "@partyround/protocol-http";
import { QuizConfigInput } from "./room-fields";
import { QuizQuestionInput } from "./quiz-payloads";
import { RoomCodeParams } from "./rooms-api";
import { Authentication } from "@partyround/protocol-auth";

const THEME_MAX = 200;
const CHAT_MESSAGE_MAX = 2_000;
const MAX_CHAT_MESSAGES = 20;
const MAX_CURRENT_QUESTIONS = 30;

export const SuggestRolesPayload = Schema.Struct({
  theme: Schema.optional(boundedText(1, THEME_MAX)),
});

export const GenerateQuizPayload = Schema.Struct({
  config: QuizConfigInput,
  locale: Schema.optional(Locale),
});

export const QuizChatMessage = Schema.Struct({
  role: Schema.Literals(["user", "assistant"]),
  content: boundedText(1, CHAT_MESSAGE_MAX),
});
export type QuizChatMessage = typeof QuizChatMessage.Type;

export const QuizChatPayload = Schema.Struct({
  messages: Schema.Array(QuizChatMessage).check(Schema.isBetweenLength(1, MAX_CHAT_MESSAGES)),
  currentQuestions: Schema.optional(
    Schema.Array(QuizQuestionInput).check(Schema.isMaxLength(MAX_CURRENT_QUESTIONS)),
  ),
  config: Schema.optional(QuizConfigInput),
  locale: Schema.optional(Locale),
});
export type QuizChatPayload = typeof QuizChatPayload.Type;

export const GeneratedQuiz = Schema.Struct({
  questions: Schema.Array(QuizQuestion),
  coverImagePrompt: Schema.optional(Schema.String),
  coverImageUrl: Schema.optional(Schema.String),
});
export type GeneratedQuiz = typeof GeneratedQuiz.Type;

export const QuizChatReply = Schema.Struct({
  reply: Schema.String,
  questions: Schema.optional(Schema.Array(QuizQuestion)),
});
export type QuizChatReply = typeof QuizChatReply.Type;

export const SignalDeckPayload = Schema.Struct({
  theme: boundedText(1, THEME_MAX),
  locale: Schema.optional(Locale),
});
export type SignalDeckPayload = typeof SignalDeckPayload.Type;

export const SignalDeckSource = Schema.Literals(["ai", "built-in"]);
export type SignalDeckSource = typeof SignalDeckSource.Type;

export const SignalDeckResult = Schema.Struct({ deck: Deck, source: SignalDeckSource });
export type SignalDeckResult = typeof SignalDeckResult.Type;

export const AiApi = HttpApiGroup.make("ai")
  .add(
    HttpApiEndpoint.post("suggestRoles", "/rooms/:code/suggest-roles", {
      params: RoomCodeParams,
      payload: SuggestRolesPayload,
      success: Schema.Array(Schema.String),
      error: ApiErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
    HttpApiEndpoint.post("generateQuiz", "/rooms/:code/generate-quiz", {
      params: RoomCodeParams,
      payload: GenerateQuizPayload,
      success: GeneratedQuiz,
      error: ApiErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
    HttpApiEndpoint.post("quizChat", "/rooms/:code/quiz-chat", {
      params: RoomCodeParams,
      payload: QuizChatPayload,
      success: QuizChatReply,
      error: ApiErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
    HttpApiEndpoint.post("signalDeck", "/rooms/:code/signal-deck", {
      params: RoomCodeParams,
      payload: SignalDeckPayload,
      success: SignalDeckResult,
      error: ApiErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  )
  .middleware(Authentication);
