import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { CoverImageService } from "./cover-image";
import { AiGenerationError } from "../game-errors";

const MockCoverImageLayer = Layer.succeed(CoverImageService, {
  generate: (prompt: string) => Effect.succeed(`covers/mock-${prompt.length}.svg`),
});

const FailingCoverImageLayer = Layer.succeed(CoverImageService, {
  generate: () => Effect.fail(new AiGenerationError({ message: "R2 upload failed", attempt: 1 })),
});

describe("CoverImageService", () => {
  test("returns an image key on success", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const service = yield* CoverImageService;
        return yield* service.generate("A colorful science quiz");
      }).pipe(Effect.provide(MockCoverImageLayer)),
    );

    expect(result).toBe("covers/mock-23.svg");
    expect(result).toContain("covers/");
  });

  test("returns different keys for different prompts", async () => {
    const [a, b] = await Effect.runPromise(
      Effect.gen(function* () {
        const service = yield* CoverImageService;
        const resultA = yield* service.generate("short");
        const resultB = yield* service.generate("a much longer prompt text");
        return [resultA, resultB] as const;
      }).pipe(Effect.provide(MockCoverImageLayer)),
    );

    expect(a).not.toBe(b);
  });

  test("fails with AiGenerationError", async () => {
    const error = await Effect.runPromise(
      Effect.gen(function* () {
        const service = yield* CoverImageService;
        return yield* service.generate("test prompt");
      }).pipe(Effect.provide(FailingCoverImageLayer), Effect.flip),
    );

    expect(error._tag).toBe("AiGenerationError");
    expect(error.message).toBe("R2 upload failed");
  });
});
