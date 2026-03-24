import { describe, it, expect } from "@effect/vitest";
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
  it.effect("returns an image key on success", () =>
    Effect.gen(function* () {
      const service = yield* CoverImageService;
      const result = yield* service.generate("A colorful science quiz");
      expect(result).toBe("covers/mock-23.svg");
      expect(result).toContain("covers/");
    }).pipe(Effect.provide(MockCoverImageLayer)),
  );

  it.effect("returns different keys for different prompts", () =>
    Effect.gen(function* () {
      const service = yield* CoverImageService;
      const a = yield* service.generate("short");
      const b = yield* service.generate("a much longer prompt text");
      expect(a).not.toBe(b);
    }).pipe(Effect.provide(MockCoverImageLayer)),
  );

  it.effect("fails with AiGenerationError", () =>
    Effect.gen(function* () {
      const service = yield* CoverImageService;
      const error = yield* service.generate("test prompt").pipe(Effect.flip);
      expect(error._tag).toBe("AiGenerationError");
      expect(error.message).toBe("R2 upload failed");
    }).pipe(Effect.provide(FailingCoverImageLayer)),
  );
});
