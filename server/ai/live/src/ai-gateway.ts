import { Effect, Layer, Option } from "effect";
import type { PackInterviewTurn } from "@partyround/protocol-library";
import {
  AiGateway,
  QuestionIndex,
  type AvoidList,
  type QuestionScope,
  type QuizDraftRequest,
} from "@partyround/server-ai-contract";
import { CoverImageService } from "./cover-image";
import { PackInterviewService } from "./pack-interview/pack-interview";
import { contentOfQuiz, replaceRepeats } from "./question-index/replace-repeats";
import { QuizChatService } from "./quiz-chat";
import { QuizGeneratorService } from "./quiz-generator";
import { RoleSuggesterService } from "./role-suggester";

export const AiGatewayUnavailable = Layer.succeed(AiGateway, { operations: Option.none() });

export const AiGatewayLive = Layer.effect(
  AiGateway,
  Effect.gen(function* () {
    const roleSuggester = yield* RoleSuggesterService;
    const quizGenerator = yield* QuizGeneratorService;
    const quizChat = yield* QuizChatService;
    const coverImages = yield* CoverImageService;
    const questionIndex = yield* QuestionIndex;
    const interviews = yield* PackInterviewService;

    const coverFor = (ownerId: string, prompt: string | undefined) =>
      prompt === undefined ? Effect.undefined : coverImages.generate(ownerId, prompt);

    // A quiz made for a room counts as the group's at once: the host plays it straight away.
    const draftQuiz = Effect.fn("AiGateway.draftQuiz")(function* (request: QuizDraftRequest) {
      const scope: QuestionScope = { ownerId: request.userId, roomId: request.roomId };
      const avoid = yield* questionIndex.avoidList(scope);
      const spec = yield* quizGenerator.generate({
        config: request.config,
        avoid,
        locale: request.locale,
      });
      const regenerate = (count: number, steer: AvoidList) =>
        quizGenerator
          .generate({
            config: { ...request.config, questionCount: count },
            avoid: steer,
            locale: request.locale,
          })
          .pipe(Effect.map((fresh) => fresh.questions));
      const questions = yield* replaceRepeats(
        questionIndex,
        scope,
        avoid,
        spec.questions,
        regenerate,
      );
      yield* questionIndex.record(scope, questions.map(contentOfQuiz), "generated");
      const coverImageUrl = yield* coverFor(request.userId, spec.coverImagePrompt);
      return {
        questions,
        coverImagePrompt: spec.coverImagePrompt,
        coverImageUrl,
      };
    });

    const interviewPack = Effect.fn("AiGateway.interviewPack")(function* (
      turn: PackInterviewTurn,
      scope?: QuestionScope,
    ) {
      if (scope === undefined) return yield* interviews.turn(turn);
      const avoid = yield* questionIndex.avoidList(scope);
      return yield* interviews.turn(turn, {
        avoid,
        repeats: (questions) => questionIndex.repeats(scope, questions),
      });
    });

    return AiGateway.of({
      operations: Option.some({
        suggestRoles: roleSuggester.suggest,
        draftQuiz,
        chat: quizChat.chat,
        interviewPack,
      }),
    });
  }),
);
