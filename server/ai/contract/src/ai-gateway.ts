import { Context, type Effect, type Option, Schema } from "effect";
import type { DatabaseError } from "@partyround/server-db";
import type { Deck, DeckLocale } from "@partyround/game-signal";
import { type QuizConfig, QuizQuestion } from "@partyround/schema";
import type { PackInterviewReply, PackInterviewTurn } from "@partyround/protocol-library";
import type { AiGenerationError } from "./ai-errors";

export type QuizDraftRequest = {
  readonly userId: string;
  readonly config: QuizConfig;
  readonly locale: string;
};

export type QuizDraft = {
  readonly questions: ReadonlyArray<QuizQuestion>;
  readonly coverImagePrompt?: string;
  readonly coverImageUrl?: string;
};

export type QuizChatRole = "user" | "assistant";

export const QuizChatMessage = Schema.Struct({
  role: Schema.Literals(["user", "assistant"]),
  content: Schema.String,
});
export type QuizChatMessage = typeof QuizChatMessage.Type;

export const QuizChatReplySpec = Schema.Struct({
  reply: Schema.String,
  questions: Schema.optional(Schema.Array(QuizQuestion)),
});
export type QuizChatReplySpec = typeof QuizChatReplySpec.Type;

export type QuizChatRequest = {
  readonly messages: ReadonlyArray<QuizChatMessage>;
  readonly currentQuestions?: ReadonlyArray<QuizQuestion>;
  readonly config?: QuizConfig;
  readonly locale?: string;
};

export type SignalDeckRequest = {
  readonly theme: string;
  readonly locale: DeckLocale;
};

export type AiOperations = {
  readonly suggestRoles: (
    theme: string | undefined,
  ) => Effect.Effect<ReadonlyArray<string>, AiGenerationError>;
  readonly draftQuiz: (
    request: QuizDraftRequest,
  ) => Effect.Effect<QuizDraft, AiGenerationError | DatabaseError>;
  readonly chat: (request: QuizChatRequest) => Effect.Effect<QuizChatReplySpec, AiGenerationError>;
  readonly generateSignalDeck: (
    request: SignalDeckRequest,
  ) => Effect.Effect<Deck, AiGenerationError>;
  // A plan in the reply always decodes as its game's `PackDraft`.
  readonly interviewPack: (
    turn: PackInterviewTurn,
  ) => Effect.Effect<PackInterviewReply, AiGenerationError>;
};

/** The AI operations, present only when a model is configured. */
export class AiGateway extends Context.Service<
  AiGateway,
  { readonly operations: Option.Option<AiOperations> }
>()("AiGateway") {}
