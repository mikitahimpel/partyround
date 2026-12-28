import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { ImageGenerationError, ImageGenerator } from "@partyround/server-images-contract";
import { imageServices } from "../../../../test-support/image-fakes";
import { CoverImageService } from "./cover-image";

const failingModel = Layer.succeed(ImageGenerator, {
  generate: () => Effect.fail(new ImageGenerationError({ message: "model down" })),
});

describe("CoverImageService", () => {
  it.effect("draws and stores a cover, answering its image id", () =>
    Effect.gen(function* () {
      const covers = yield* CoverImageService;
      const id = yield* covers.generate("owner", "A colourful science quiz");
      expect(id).toMatch(/^[0-9a-f-]{36}$/);
    }).pipe(Effect.provide(CoverImageService.layer.pipe(Layer.provide(imageServices())))),
  );

  it.effect("reports a model failure as an AI generation error", () =>
    Effect.gen(function* () {
      const covers = yield* CoverImageService;
      const error = yield* Effect.flip(covers.generate("owner", "A quiz"));
      expect(error._tag).toBe("AiGenerationError");
      expect(error.message).toContain("model down");
    }).pipe(
      Effect.provide(
        CoverImageService.layer.pipe(Layer.provide(imageServices({ generator: failingModel }))),
      ),
    ),
  );
});
