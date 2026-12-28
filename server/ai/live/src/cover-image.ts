import { Context, Effect, Layer } from "effect";
import { ImageStore } from "@partyround/server-images-contract";
import { AiGenerationError } from "@partyround/server-ai-contract";

const COVER_ALT_PREFIX = "Cover: ";

// A quiz cover is drawn by the configured image model (a placeholder without one) and stored
// like any other picture of the user's, so the cover is an image id the API serves.
export class CoverImageService extends Context.Service<
  CoverImageService,
  {
    readonly generate: (
      ownerId: string,
      prompt: string,
    ) => Effect.Effect<string, AiGenerationError>;
  }
>()("CoverImageService") {
  static readonly layer = Layer.effect(
    CoverImageService,
    Effect.gen(function* () {
      const images = yield* ImageStore;

      const generate = Effect.fn("CoverImageService.generate")(function* (
        ownerId: string,
        prompt: string,
      ) {
        const alt = `${COVER_ALT_PREFIX}${prompt}`.slice(0, 200);
        const stored = yield* images
          .generate(ownerId, prompt, alt)
          .pipe(
            Effect.mapError(
              (error) => new AiGenerationError({ message: error.message, attempt: 1 }),
            ),
          );
        return stored.id;
      });

      return CoverImageService.of({ generate });
    }),
  );
}
