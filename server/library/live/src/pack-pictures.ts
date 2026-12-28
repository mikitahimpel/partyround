import { Effect, Layer, Schema } from "effect";
import { LibraryRejectedError, PackPictures } from "@partyround/server-library-contract";
import { resolveImageRequests, type ImageRequest } from "@partyround/game-sdk";
import { PackDraft, type PackDraftInput } from "@partyround/protocol-library";
import { ImageStore } from "@partyround/server-images-contract";
import { AiQuota } from "@partyround/server-room-contract";

const rejected = (message: string) => new LibraryRejectedError({ message });

const checkDraft = (fields: unknown) =>
  Schema.decodeUnknownEffect(PackDraft)(fields).pipe(
    Effect.mapError((error) => rejected(error.message)),
  );

export const PackPicturesLive = Layer.effect(
  PackPictures,
  Effect.gen(function* () {
    const images = yield* ImageStore;
    const quota = yield* AiQuota;

    const draw = Effect.fn("PackPictures.draw")(function* (ownerId: string, request: ImageRequest) {
      yield* quota
        .consume(ownerId, "generate-image")
        .pipe(
          Effect.catchTag("AiRateLimitError", ({ retryAfterSeconds }) =>
            Effect.fail(rejected(`Too many pictures; try again in ${retryAfterSeconds} seconds`)),
          ),
        );
      const stored = yield* images.generate(ownerId, request.generate, request.alt).pipe(
        Effect.catchTags({
          ImageGenerationError: ({ message }) =>
            Effect.fail(rejected(`Could not draw "${request.generate}": ${message}`)),
          ImageRejectedError: ({ message }) =>
            Effect.fail(rejected(`The picture for "${request.generate}" was refused: ${message}`)),
        }),
      );
      return { imageId: stored.id, ...(stored.alt === undefined ? {} : { alt: stored.alt }) };
    });

    const resolve = Effect.fn("PackPictures.resolve")(function* (
      ownerId: string,
      input: PackDraftInput,
    ) {
      const content = yield* resolveImageRequests(input.content, (request) =>
        draw(ownerId, request),
      );
      return yield* checkDraft({ ...input, content });
    });

    return PackPictures.of({ resolve });
  }),
);
