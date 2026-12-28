import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Stream } from "effect";
import { LanguageModel } from "effect/ai";
import { SignalDeckGeneratorService } from "./signal-deck-generator";
import { textResponseParts } from "./model";

const words = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}${index}`);

const modelAnswering = (answer: unknown) => {
  let calls = 0;
  const layer = Layer.effect(
    LanguageModel.LanguageModel,
    LanguageModel.make({
      generateText: () => {
        calls += 1;
        return Effect.succeed(textResponseParts(JSON.stringify(answer)));
      },
      streamText: () => Stream.empty,
    }),
  );
  return { layer: SignalDeckGeneratorService.layer.pipe(Layer.provide(layer)), calls: () => calls };
};

const generate = Effect.gen(function* () {
  const service = yield* SignalDeckGeneratorService;
  return yield* service.generate({ theme: "Space", locale: "en" });
});

describe("SignalDeckGeneratorService", () => {
  it.effect("returns a validated deck in the requested locale", () => {
    const model = modelAnswering({
      title: " Space ",
      candidates: words("Planet", 18),
      clues: words("Clue", 36),
    });
    return Effect.gen(function* () {
      const deck = yield* generate;
      expect(deck).toMatchObject({ id: "ai:Space", title: "Space", locale: "en" });
      expect(deck.candidates).toHaveLength(18);
      expect(deck.clues).toHaveLength(36);
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("drops repeated words before validating", () => {
    const model = modelAnswering({
      title: "Space",
      candidates: [...words("Planet", 6), "planet0", " "],
      clues: [...words("Clue", 16), "PLANET1", "Clue0"],
    });
    return Effect.gen(function* () {
      const deck = yield* generate;
      expect(deck.candidates).toEqual(words("Planet", 6));
      expect(deck.clues).toEqual(words("Clue", 16));
    }).pipe(Effect.provide(model.layer));
  });

  it.effect("fails with AiGenerationError after retrying a deck too small to play", () => {
    const model = modelAnswering({ title: "Space", candidates: ["Sun"], clues: ["Hot"] });
    return Effect.gen(function* () {
      const error = yield* Effect.flip(generate);
      expect(error._tag).toBe("AiGenerationError");
      expect(error.attempt).toBe(2);
      expect(model.calls()).toBe(2);
    }).pipe(Effect.provide(model.layer));
  });
});
