import { Effect, Layer, Option } from "effect";
import { AiGateway, type QuizDraftRequest } from "@partyround/server-ai-contract";
import { CoverImageService } from "./cover-image";
import { PackInterviewService } from "./pack-interview/pack-interview";
import { QuizChatService } from "./quiz-chat";
import { hashQuestion, QuizGeneratorService } from "./quiz-generator";
import { QuizRepository } from "./quiz-repository";
import { RoleSuggesterService } from "./role-suggester";
import { SignalDeckGeneratorService } from "./signal-deck-generator";

export const AiGatewayUnavailable = Layer.succeed(AiGateway, { operations: Option.none() });

export const AiGatewayLive = Layer.effect(
  AiGateway,
  Effect.gen(function* () {
    const roleSuggester = yield* RoleSuggesterService;
    const quizGenerator = yield* QuizGeneratorService;
    const quizChat = yield* QuizChatService;
    const coverImages = yield* CoverImageService;
    const quizRepository = yield* QuizRepository;
    const signalDecks = yield* SignalDeckGeneratorService;
    const interviews = yield* PackInterviewService;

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
        interviewPack: interviews.turn,
      }),
    });
  }),
);
