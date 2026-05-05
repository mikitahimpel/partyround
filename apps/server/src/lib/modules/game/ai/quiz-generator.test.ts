import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { QuizGeneratorService, hashQuestion, makeQuizGeneratorLayer } from "./quiz-generator";
import { AiModelService } from "./model-client";

const MockAiModelLayer = Layer.succeed(AiModelService, {
  generateText: () =>
    Effect.succeed(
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
});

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

  it("uses the injected AI model service", () =>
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
      Effect.provide(makeQuizGeneratorLayer().pipe(Layer.provide(MockAiModelLayer))),
      Effect.runPromise,
    ));
});
