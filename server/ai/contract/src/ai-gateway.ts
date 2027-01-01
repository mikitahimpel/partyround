import { Context, type Effect, type Option, Schema } from "effect";
import type { DatabaseError } from "@partyround/server-db";
import { type QuizConfig, QuizQuestion } from "@partyround/schema";
import type { PackInterviewReply, PackInterviewTurn } from "@partyround/protocol-library";
import type { JudgeRequest, JudgeVerdict } from "@partyround/game-sdk";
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

export type AiOperations = {
  readonly suggestRoles: (
    theme: string | undefined,
  ) => Effect.Effect<ReadonlyArray<string>, AiGenerationError>;
  readonly draftQuiz: (
    request: QuizDraftRequest,
  ) => Effect.Effect<QuizDraft, AiGenerationError | DatabaseError>;
  readonly chat: (request: QuizChatRequest) => Effect.Effect<QuizChatReplySpec, AiGenerationError>;
  /** A typed answer a game could not match: yes, no, or unsure (the players then vote). */
  readonly judgeAnswer: (request: JudgeRequest) => Effect.Effect<JudgeVerdict, AiGenerationError>;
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
