import { describe, it, expect } from "vitest";
import { Effect, Layer, Stream } from "effect";
import { LanguageModel } from "@effect/ai";
import { QuizChatService, makeQuizChatLayer } from "./quiz-chat";
import { textResponseParts } from "./model";

const makeMockLanguageModel = (jsonBody: object) =>
  Layer.effect(
    LanguageModel.LanguageModel,
    LanguageModel.make({
      generateText: () => Effect.succeed(textResponseParts(JSON.stringify(jsonBody))),
      streamText: () => Stream.empty,
    }),
  );

describe("QuizChatService", () => {
  it("returns a reply with no questions when the host is just chatting", () =>
    Effect.gen(function* () {
      const service = yield* QuizChatService;
      const result = yield* service.chat({
        messages: [
          { role: "user", content: "What categories would you suggest for a 90s pop quiz?" },
        ],
      });

      expect(result.reply).toBe("How about music, film, and sitcoms?");
      expect(result.questions).toBeUndefined();
    }).pipe(
      Effect.provide(
        makeQuizChatLayer().pipe(
          Layer.provide(makeMockLanguageModel({ reply: "How about music, film, and sitcoms?" })),
        ),
      ),
      Effect.runPromise,
    ));

  it("returns reply + full updated question set when the host asks for changes", () =>
    Effect.gen(function* () {
      const service = yield* QuizChatService;
      const result = yield* service.chat({
        messages: [{ role: "user", content: "Generate 1 question about Ada Lovelace." }],
      });

      expect(result.reply).toBe("Swapped in an Ada Lovelace question.");
      expect(result.questions?.length).toBe(1);
      expect(result.questions?.[0]?.question).toBe("Who wrote the first computer program?");
    }).pipe(
      Effect.provide(
        makeQuizChatLayer().pipe(
          Layer.provide(
            makeMockLanguageModel({
              reply: "Swapped in an Ada Lovelace question.",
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
            }),
          ),
        ),
      ),
      Effect.runPromise,
    ));

  it("retries and fails with AiGenerationError when the model returns invalid JSON", () =>
    Effect.gen(function* () {
      const service = yield* QuizChatService;
      const error = yield* service
        .chat({ messages: [{ role: "user", content: "hi" }] })
        .pipe(Effect.flip);

      expect(error._tag).toBe("AiGenerationError");
      expect(error.attempt).toBe(2);
    }).pipe(
      Effect.provide(
        makeQuizChatLayer().pipe(Layer.provide(makeMockLanguageModel({ wrong: "shape" }))),
      ),
      Effect.runPromise,
    ));
});
