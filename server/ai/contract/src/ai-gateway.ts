import { Context, type Effect, type Option, Schema } from "effect";
import type { DatabaseError } from "@partyround/server-db";
import { type QuizConfig, QuizQuestion } from "@partyround/schema";
import type { PackInterviewReply, PackInterviewTurn } from "@partyround/protocol-library";
import type { AiGenerationError } from "./ai-errors";
import type { QuestionScope } from "./question-index";

export type QuizDraftRequest = {
  readonly userId: string;
  readonly config: QuizConfig;
  readonly locale: string;
  /** The room the quiz is for, whose games count as played as well as the owner's. */
  readonly roomId?: string | undefined;
  /** False when the caller shows no cover, so none is drawn (it costs time and an image). */
  readonly cover?: boolean | undefined;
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
  // A plan in the reply always decodes as its game's `PackDraft`. With a scope, the plan is
  // kept clear of the questions that scope has already met.
  readonly interviewPack: (
    turn: PackInterviewTurn,
    scope?: QuestionScope,
  ) => Effect.Effect<PackInterviewReply, AiGenerationError>;
};

/** The AI operations, present only when a model is configured. */
export class AiGateway extends Context.Service<
  AiGateway,
  { readonly operations: Option.Option<AiOperations> }
>()("AiGateway") {}
