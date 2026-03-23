import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { RoleSuggesterService } from "./role-suggester";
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

describe("RoleSuggesterService", () => {
  test("returns suggestions without a theme", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const service = yield* RoleSuggesterService;
        return yield* service.suggest();
      }).pipe(Effect.provide(MockRoleSuggesterLayer)),
    );

    expect(result).toEqual(mockSuggestions);
    expect(result.length).toBeGreaterThanOrEqual(5);
  });

  test("returns themed suggestions", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const service = yield* RoleSuggesterService;
        return yield* service.suggest("science");
      }).pipe(Effect.provide(MockRoleSuggesterLayer)),
    );

    expect(result).toContain("Marie Curie");
    expect(result).toContain("Isaac Newton");
  });

  test("fails with AiGenerationError", async () => {
    const error = await Effect.runPromise(
      Effect.gen(function* () {
        const service = yield* RoleSuggesterService;
        return yield* service.suggest();
      }).pipe(Effect.provide(FailingRoleSuggesterLayer), Effect.flip),
    );

    expect(error._tag).toBe("AiGenerationError");
    expect(error.message).toBe("API unavailable");
  });
});
