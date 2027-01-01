import { describe, expect, it } from "@effect/vitest";
import { Effect, Fiber, Layer, Option } from "effect";
import { TestClock } from "effect/testing";
import type { QuizQuestion } from "@partyround/schema";
import {
  AiGateway,
  AiGenerationError,
  type QuizDraftRequest,
} from "@partyround/server-ai-contract";
import { recordingQuestionIndex } from "@partyround/server-ai-contract/testing";
import { AiGatewayLive, QUIZ_CALL_TIMEOUT } from "./ai-gateway";
import { CoverImageService } from "./cover-image";
import { PackInterviewService } from "./pack-interview/pack-interview";
import { QuizChatService } from "./quiz-chat";
import { QuizGeneratorService } from "./quiz-generator";
import { RoleSuggesterService } from "./role-suggester";

const question = (id: string): QuizQuestion => ({
  id,
  question: `Which cartoon is number ${id}?`,
  controlType: "text-input",
  options: [],
  correctAnswers: [`Cartoon ${id}`],
  difficulty: "medium",
});

const REQUEST: QuizDraftRequest = {
  userId: "ana",
  roomId: "room-1",
  locale: "ru",
  config: {
    primaryTheme: "Советские мультфильмы",
    category: "general",
    difficulty: "medium",
    teamMode: "ffa",
    questionCount: 4,
  },
};

type Generate = QuizGeneratorService["Service"]["generate"];

const gatewayWith = (generate: Generate, cover: CoverImageService["Service"]["generate"]) => {
  const unused = () => Effect.die("not used here");
  return AiGatewayLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.succeed(QuizGeneratorService, QuizGeneratorService.of({ generate })),
        Layer.succeed(CoverImageService, CoverImageService.of({ generate: cover })),
        Layer.succeed(RoleSuggesterService, RoleSuggesterService.of({ suggest: unused })),
        Layer.succeed(QuizChatService, QuizChatService.of({ chat: unused })),
        Layer.succeed(PackInterviewService, PackInterviewService.of({ turn: unused })),
        recordingQuestionIndex().layer,
      ),
    ),
  );
};

const draft = (request: QuizDraftRequest = REQUEST) =>
  AiGateway.use((gateway) => Option.getOrThrow(gateway.operations).draftQuiz(request));

const fourQuestions: Generate = () =>
  Effect.succeed({
    questions: ["1", "2", "3", "4"].map(question),
    coverImagePrompt: "A fox in a winter forest",
  });

describe("AiGateway.draftQuiz", () => {
  it.effect("fails, instead of hanging, when the model does not answer in time", () =>
    Effect.gen(function* () {
      const fiber = yield* Effect.forkChild(draft());
      yield* TestClock.adjust(QUIZ_CALL_TIMEOUT);
      const error = yield* Effect.flip(Fiber.join(fiber));
      expect(error).toBeInstanceOf(AiGenerationError);
    }).pipe(
      Effect.provide(
        gatewayWith(
          () => Effect.never,
          () => Effect.succeed("cover-id"),
        ),
      ),
    ),
  );

  it.effect("draws no cover when the caller shows none", () => {
    const covers: Array<string> = [];
    const cover = (_owner: string, prompt: string) =>
      Effect.sync(() => {
        covers.push(prompt);
        return "cover-id";
      });
    return Effect.gen(function* () {
      const quiz = yield* draft({ ...REQUEST, cover: false });
      expect(quiz.questions).toHaveLength(4);
      expect(quiz.coverImageUrl).toBeUndefined();
      expect(covers).toEqual([]);
    }).pipe(Effect.provide(gatewayWith(fourQuestions, cover)));
  });

  it.effect("returns the quiz without a cover when the cover fails", () =>
    Effect.gen(function* () {
      const quiz = yield* draft();
      expect(quiz.questions).toHaveLength(4);
      expect(quiz.coverImageUrl).toBeUndefined();
    }).pipe(
      Effect.provide(
        gatewayWith(fourQuestions, () =>
          Effect.fail(new AiGenerationError({ message: "no image model", attempt: 1 })),
        ),
      ),
    ),
  );
});
