import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { LanguageModel } from "@effect/ai";
import { makeAnthropicLanguageModelLayer } from "./anthropic";

describe("makeAnthropicLanguageModelLayer", () => {
  it("provides Effect LanguageModel through the Anthropic provider package", () =>
    Effect.gen(function* () {
      const model = yield* LanguageModel.LanguageModel;

      expect(typeof model.generateObject).toBe("function");
      expect(typeof model.generateText).toBe("function");
    }).pipe(
      Effect.provide(makeAnthropicLanguageModelLayer("anthropic-key", "claude-test-model")),
      Effect.runPromise,
    ));
});
