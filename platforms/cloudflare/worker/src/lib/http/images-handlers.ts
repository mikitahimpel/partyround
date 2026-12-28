import { Effect, Stream } from "effect";
import { HttpServerResponse } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { type ApiError } from "@partyround/protocol-http";
import { ImageStore } from "@partyround/server-images-contract";
import { AiQuota } from "@partyround/server-room-contract";
import { toApiError, type DomainError } from "./api-errors";
import { GuestRefusal, requireRegisteredUser } from "./room-access";

// An id always names the same bytes, so browsers and the edge may keep a picture for a year.
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

const asOwner = <A, E extends DomainError | ApiError, R>(
  refusal: GuestRefusal,
  run: (ownerId: string) => Effect.Effect<A, E, R>,
) =>
  requireRegisteredUser(refusal).pipe(
    Effect.flatMap((user) => run(user.id)),
    Effect.catch(toApiError),
  );

const collectBytes = (body: Stream.Stream<Uint8Array, unknown>) =>
  Stream.runCollect(body).pipe(
    Effect.map((parts) => {
      const bytes = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
      let offset = 0;
      for (const part of parts) {
        bytes.set(part, offset);
        offset += part.length;
      }
      return bytes;
    }),
  );

const imageResponse = (image: { readonly bytes: Uint8Array; readonly contentType: string }) =>
  HttpServerResponse.uint8Array(image.bytes, {
    contentType: image.contentType,
    headers: { "cache-control": IMMUTABLE_CACHE, "x-content-type-options": "nosniff" },
  });

export const ImagesHandlersLive = HttpApiBuilder.group(PartyRoundApi, "images", (handlers) =>
  Effect.gen(function* () {
    const images = yield* ImageStore;
    const quota = yield* AiQuota;

    return handlers
      .handle("upload", ({ query, payload }) =>
        asOwner(GuestRefusal.uploadImage, (owner) =>
          collectBytes(payload).pipe(
            Effect.orDie,
            Effect.flatMap((bytes) =>
              images.put(owner, { bytes, source: "upload", alt: query.alt }),
            ),
          ),
        ),
      )
      .handle("generate", ({ payload }) =>
        asOwner(GuestRefusal.generateImage, (owner) =>
          quota
            .consume(owner, "generate-image")
            .pipe(Effect.andThen(images.generate(owner, payload.prompt, payload.alt))),
        ),
      )
      .handle("get", ({ params }) =>
        images.read(params.id).pipe(Effect.map(imageResponse), Effect.catch(toApiError)),
      )
      .handle("remove", ({ params }) =>
        asOwner(GuestRefusal.removeImage, (owner) => images.remove(owner, params.id)),
      );
  }),
);
