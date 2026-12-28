import { Context, Effect, Layer, Schema } from "effect";
import { resolveImageRequests, type ImageRequest } from "@partyround/game-core";
import { PackDraft, type PackDraftInput } from "@partyround/protocol";
import { ImageStore } from "../image";
import { AiQuota } from "../room";
import { LibraryRejectedError } from "./library-errors";

const rejected = (message: string) => new LibraryRejectedError({ message });

const checkDraft = (fields: unknown) =>
  Schema.decodeUnknownEffect(PackDraft)(fields).pipe(
    Effect.mapError((error) => rejected(error.message)),
  );

/** Draws and stores every `{ generate }` picture of an authored pack, then checks the pack. */
export class PackPictures extends Context.Service<PackPictures>()("PackPictures", {
  make: Effect.gen(function* () {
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

    return { resolve };
  }),
}) {
  static readonly layer = Layer.effect(PackPictures, PackPictures.make);
}
