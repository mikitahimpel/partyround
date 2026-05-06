import { describe, it, expect } from "vitest";
import { Effect, Layer, Stream } from "effect";
import { LanguageModel } from "@effect/ai";
import { QuizGeneratorService, hashQuestion, makeQuizGeneratorLayer } from "./quiz-generator";
import { textResponseParts } from "./model";

const MockLanguageModelLayer = Layer.effect(
  LanguageModel.LanguageModel,
  LanguageModel.make({
    generateText: () =>
      Effect.succeed(
        textResponseParts(
          JSON.stringify({
            questions: [
              {
                id: "question-1",
                question: "Who wrote the first computer program?",
                controlType: "single-select",
                options: [
                  { id: "ada", label: "Ada Lovelace" },
                  { id: "grace", label: "Grace Hopper" },
                ],
                correctAnswers: ["ada"],
                difficulty: "easy",
                points: 5,
              },
            ],
            coverImagePrompt: "Victorian computing machine",
          }),
        ),
      ),
    streamText: () => Stream.empty,
  }),
);

const InvalidLanguageModelLayer = Layer.effect(
  LanguageModel.LanguageModel,
  LanguageModel.make({
    generateText: () =>
      Effect.succeed(
        textResponseParts(
          JSON.stringify({
            questions: [{ id: "invalid-question" }],
            coverImagePrompt: "Invalid questions",
          }),
        ),
      ),
    streamText: () => Stream.empty,
  }),
);

describe("quiz-generator pure functions", () => {
  describe("hashQuestion", () => {
    it("returns a string", () => {
      expect(typeof hashQuestion("What is 2+2?")).toBe("string");
    });

    it("same input produces same hash", () => {
      const a = hashQuestion("What is the capital of France?");
      const b = hashQuestion("What is the capital of France?");
      expect(a).toBe(b);
    });

    it("different inputs produce different hashes", () => {
      const a = hashQuestion("What is the capital of France?");
      const b = hashQuestion("What is the capital of Germany?");
      expect(a).not.toBe(b);
    });

    it("empty string produces a hash", () => {
      const result = hashQuestion("");
      expect(typeof result).toBe("string");
      expect(result).toBe("0");
    });

    it("hash is base-36 encoded", () => {
      const result = hashQuestion("Test question");
      expect(/^[0-9a-z]+$/.test(result)).toBe(true);
    });
  });

  it("uses the injected Effect language model", () =>
    Effect.gen(function* () {
      const service = yield* QuizGeneratorService;
      const result = yield* service.generate({
        config: {
          primaryTheme: "Computing history",
          category: "technology",
          difficulty: "easy",
          teamMode: "ffa",
          questionCount: 1,
        },
        excludeHashes: [],
      });

      expect(result.questions[0]?.question).toBe("Who wrote the first computer program?");
      expect(result.coverImagePrompt).toBe("Victorian computing machine");
    }).pipe(
      Effect.provide(makeQuizGeneratorLayer().pipe(Layer.provide(MockLanguageModelLayer))),
      Effect.runPromise,
    ));

  it("retries schema failures through Effect AI structured output", () =>
    Effect.gen(function* () {
      const service = yield* QuizGeneratorService;
      const error = yield* service
        .generate({
          config: {
            primaryTheme: "Computing history",
            category: "technology",
            difficulty: "easy",
            teamMode: "ffa",
            questionCount: 1,
          },
          excludeHashes: [],
        })
        .pipe(Effect.flip);

      expect(error._tag).toBe("AiGenerationError");
      expect(error.attempt).toBe(3);
    }).pipe(
      Effect.provide(makeQuizGeneratorLayer().pipe(Layer.provide(InvalidLanguageModelLayer))),
      Effect.runPromise,
    ));
});
