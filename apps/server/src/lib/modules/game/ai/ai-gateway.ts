import { Context, Effect, Layer, Option } from "effect";
import type { Deck } from "@partyround/game-signal";
import type { QuizConfig, QuizQuestion } from "@partyround/schema";
import type { DatabaseError } from "@partyround/db";
import type { AiGenerationError } from "../game-errors";
import { QuizRepository } from "../quiz-repository";
import { CoverImageService } from "./cover-image";
import { QuizChatService, type QuizChatRequest, type QuizChatReplySpec } from "./quiz-chat";
import { hashQuestion, QuizGeneratorService } from "./quiz-generator";
import { RoleSuggesterService } from "./role-suggester";
import { SignalDeckGeneratorService, type SignalDeckRequest } from "./signal-deck-generator";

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
};

export class AiGateway extends Context.Service<
  AiGateway,
  { readonly operations: Option.Option<AiOperations> }
>()("AiGateway") {
  static readonly unavailable = Layer.succeed(AiGateway, { operations: Option.none() });

  static readonly layer = Layer.effect(
    AiGateway,
    Effect.gen(function* () {
      const roleSuggester = yield* RoleSuggesterService;
      const quizGenerator = yield* QuizGeneratorService;
      const quizChat = yield* QuizChatService;
      const coverImages = yield* CoverImageService;
      const quizRepository = yield* QuizRepository;
      const signalDecks = yield* SignalDeckGeneratorService;

      const coverFor = (ownerId: string, prompt: string | undefined) =>
        prompt === undefined ? Effect.undefined : coverImages.generate(ownerId, prompt);

      const draftQuiz = Effect.fn("AiGateway.draftQuiz")(function* (request: QuizDraftRequest) {
        const excludeHashes = yield* quizRepository.getSeenQuestionHashes(request.userId);
        const spec = yield* quizGenerator.generate({
          config: request.config,
          excludeHashes,
          locale: request.locale,
        });
        if (spec.questions.length > 0) {
          const hashes = spec.questions.map((question) => hashQuestion(question.question));
          yield* quizRepository.recordSeenQuestions(request.userId, hashes);
        }
        const coverImageUrl = yield* coverFor(request.userId, spec.coverImagePrompt);
        return {
          questions: spec.questions,
          coverImagePrompt: spec.coverImagePrompt,
          coverImageUrl,
        };
      });

      return AiGateway.of({
        operations: Option.some({
          suggestRoles: roleSuggester.suggest,
          draftQuiz,
          chat: quizChat.chat,
          generateSignalDeck: signalDecks.generate,
        }),
      });
    }),
  );
}
