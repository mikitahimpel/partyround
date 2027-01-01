import { Clock, Duration, Effect, Layer, Option } from "effect";
import type { PackInterviewTurn } from "@partyround/protocol-library";
import {
  AiGateway,
  AiGenerationError,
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

// One model call for a quiz: past this the provider is stuck, and the host should hear so
// rather than wait on a spinner (the web gives up at 60 s).
export const QUIZ_CALL_TIMEOUT = Duration.seconds(45);
// Replacing repeated questions is worth another call only this early in the request; later the
// repeats are left out and the quiz comes back shorter.
export const REPLACEMENT_BUDGET_MS = 20_000;
// A cover is a nicety: drawn within this or not at all.
export const COVER_TIMEOUT = Duration.seconds(15);

const timedOut = () =>
  new AiGenerationError({ message: "The model did not answer in time", attempt: 1 });

export const AiGatewayLive = Layer.effect(
  AiGateway,
  Effect.gen(function* () {
    const roleSuggester = yield* RoleSuggesterService;
    const quizGenerator = yield* QuizGeneratorService;
    const quizChat = yield* QuizChatService;
    const coverImages = yield* CoverImageService;
    const questionIndex = yield* QuestionIndex;
    const interviews = yield* PackInterviewService;

    // A cover that fails or takes too long leaves the quiz without one; it never fails the quiz.
    const coverFor = (ownerId: string, prompt: string | undefined) =>
      prompt === undefined
        ? Effect.undefined
        : coverImages.generate(ownerId, prompt).pipe(
            Effect.timeout(COVER_TIMEOUT),
            Effect.catch((error) =>
              Effect.logWarning("Quiz cover skipped", error).pipe(Effect.as(undefined)),
            ),
          );

    const generateOnce = (request: QuizDraftRequest, questionCount: number, avoid: AvoidList) =>
      quizGenerator
        .generate({
          config: { ...request.config, questionCount },
          avoid,
          locale: request.locale,
        })
        .pipe(
          Effect.timeoutOrElse({
            duration: QUIZ_CALL_TIMEOUT,
            orElse: () => Effect.fail(timedOut()),
          }),
        );

    // A quiz made for a room counts as the group's at once: the host plays it straight away.
    const draftQuiz = Effect.fn("AiGateway.draftQuiz")(function* (request: QuizDraftRequest) {
      const startedAt = yield* Clock.currentTimeMillis;
      const scope: QuestionScope = { ownerId: request.userId, roomId: request.roomId };
      const avoid = yield* questionIndex.avoidList(scope);
      const spec = yield* generateOnce(request, request.config.questionCount, avoid);
      const mayRegenerate = Effect.map(
        Clock.currentTimeMillis,
        (now) => now - startedAt < REPLACEMENT_BUDGET_MS,
      );
      const regenerate = (count: number, steer: AvoidList) =>
        generateOnce(request, count, steer).pipe(Effect.map((fresh) => fresh.questions));
      const questions = yield* replaceRepeats(
        questionIndex,
        scope,
        avoid,
        spec.questions,
        regenerate,
        mayRegenerate,
      );
      yield* questionIndex.record(scope, questions.map(contentOfQuiz), "generated");
      const wantsCover = request.cover !== false;
      const coverImageUrl = wantsCover
        ? yield* coverFor(request.userId, spec.coverImagePrompt)
        : undefined;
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
