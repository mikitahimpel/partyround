import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { LanguageModel } from "effect/ai";
import { makeGoogleLanguageModelLayer } from "./google";

describe("makeGoogleLanguageModelLayer", () => {
  it("provides Effect LanguageModel through the OpenAI-compatible Gemini endpoint", () =>
    Effect.gen(function* () {
      const model = yield* LanguageModel.LanguageModel;

      expect(typeof model.generateObject).toBe("function");
      expect(typeof model.generateText).toBe("function");
    }).pipe(
      Effect.provide(makeGoogleLanguageModelLayer("google-key", "gemini-test-model")),
      Effect.runPromise,
    ));
});
