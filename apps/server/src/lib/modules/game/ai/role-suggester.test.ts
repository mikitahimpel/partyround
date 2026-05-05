import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoleSuggesterService, makeRoleSuggesterLayer } from "./role-suggester";
import { AiModelService } from "./model-client";
import { AiGenerationError } from "../game-errors";

const mockSuggestions = ["Albert Einstein", "Sherlock Holmes", "Cleopatra", "Mario", "Darth Vader"];

const MockRoleSuggesterLayer = Layer.succeed(RoleSuggesterService, {
  suggest: (theme?: string) =>
    Effect.succeed(
      theme === "science"
        ? ["Albert Einstein", "Marie Curie", "Isaac Newton", "Nikola Tesla", "Galileo Galilei"]
        : mockSuggestions,
    ),
});

const FailingRoleSuggesterLayer = Layer.succeed(RoleSuggesterService, {
  suggest: () => Effect.fail(new AiGenerationError({ message: "API unavailable", attempt: 2 })),
});

const MockAiModelLayer = Layer.succeed(AiModelService, {
  generateText: () => Effect.succeed('["Ada Lovelace", "Grace Hopper", "Alan Turing"]'),
});

describe("RoleSuggesterService", () => {
  it("returns suggestions without a theme", () =>
    Effect.gen(function* () {
      const service = yield* RoleSuggesterService;
      const result = yield* service.suggest();
      expect(result).toEqual(mockSuggestions);
      expect(result.length).toBeGreaterThanOrEqual(5);
    }).pipe(Effect.provide(MockRoleSuggesterLayer), Effect.runPromise));

  it("returns themed suggestions", () =>
    Effect.gen(function* () {
      const service = yield* RoleSuggesterService;
      const result = yield* service.suggest("science");
      expect(result).toContain("Marie Curie");
      expect(result).toContain("Isaac Newton");
    }).pipe(Effect.provide(MockRoleSuggesterLayer), Effect.runPromise));

  it("fails with AiGenerationError", () =>
    Effect.gen(function* () {
      const service = yield* RoleSuggesterService;
      const error = yield* service.suggest().pipe(Effect.flip);
      expect(error._tag).toBe("AiGenerationError");
      expect(error.message).toBe("API unavailable");
    }).pipe(Effect.provide(FailingRoleSuggesterLayer), Effect.runPromise));

  it("uses the injected AI model service", () =>
    Effect.gen(function* () {
      const service = yield* RoleSuggesterService;
      const result = yield* service.suggest("computer science");
      expect(result).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    }).pipe(
      Effect.provide(makeRoleSuggesterLayer().pipe(Layer.provide(MockAiModelLayer))),
      Effect.runPromise,
    ));
});
