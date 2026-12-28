import { Clock, Context, Effect, Layer } from "effect";
import type { ImageSource, StoredImage } from "@partyround/protocol";
import { inspectImage } from "./image-bytes";
import { ImageBucket } from "./image-bucket";
import { ImageNotFoundError, ImageRejectedError } from "./image-errors";
import { ImageFetcher } from "./image-fetcher";
import { ImageGenerator } from "./image-generator";
import { ImageRepository, type ImageRecord } from "./image-repository";

const KEY_PREFIX = "images/";
// Pictures are never removed on their own. A room copies its pack's content, image ids included,
// so deleting or editing a pack must not take pictures from a game in progress; nor may a copy of
// the pack lose them. TODO: sweep pictures no pack has named for 30 days, once packs record when
// they last named each id; until then owners delete pictures with `DELETE /images/:id`.
const ALT_MAX_LENGTH = 200;

export interface NewImage {
  readonly bytes: Uint8Array;
  readonly source: ImageSource;
  readonly alt?: string | undefined;
  readonly declaredType?: string | undefined;
}

const keyOf = (id: string) => `${KEY_PREFIX}${id}`;

const toStored = ({ ownerId: _ownerId, ...image }: ImageRecord): StoredImage => image;

// A generated picture describes itself with its prompt until the author writes better alt text.
const altFromPrompt = (prompt: string) => prompt.slice(0, ALT_MAX_LENGTH).trim();

export class ImageStore extends Context.Service<ImageStore>()("ImageStore", {
  make: Effect.gen(function* () {
    const bucket = yield* ImageBucket;
    const repository = yield* ImageRepository;
    const generator = yield* ImageGenerator;
    const fetcher = yield* ImageFetcher;

    const inspect = (image: NewImage) =>
      Effect.fromResult(inspectImage(image.bytes, image.declaredType)).pipe(
        Effect.mapError((message) => new ImageRejectedError({ message })),
      );

    const put = Effect.fn("ImageStore.put")(function* (ownerId: string, image: NewImage) {
      const facts = yield* inspect(image);
      const id = crypto.randomUUID();
      const createdAt = yield* Clock.currentTimeMillis;
      const record: ImageRecord = {
        id,
        ownerId,
        ...facts,
        size: image.bytes.length,
        source: image.source,
        createdAt,
        ...(image.alt === undefined ? {} : { alt: image.alt }),
      };
      yield* bucket.put(keyOf(id), { bytes: image.bytes, contentType: facts.contentType });
      yield* repository.insert(record);
      return toStored(record);
    });

    const generate = Effect.fn("ImageStore.generate")(function* (
      ownerId: string,
      prompt: string,
      alt: string | undefined,
    ) {
      const drawn = yield* generator.generate(prompt);
      const image = {
        bytes: drawn.bytes,
        source: "generated" as const,
        alt: alt ?? altFromPrompt(prompt),
      };
      return yield* put(ownerId, { ...image, declaredType: drawn.contentType });
    });

    const fromUrl = Effect.fn("ImageStore.fromUrl")(function* (
      ownerId: string,
      url: string,
      alt: string | undefined,
    ) {
      const fetched = yield* fetcher.fetch(url);
      return yield* put(ownerId, { bytes: fetched.bytes, source: "url", alt });
    });

    const read = Effect.fn("ImageStore.read")(function* (id: string) {
      const record = yield* repository.find(id);
      if (record === undefined) return yield* new ImageNotFoundError({ id });
      const stored = yield* bucket.get(keyOf(id));
      if (stored === undefined) return yield* new ImageNotFoundError({ id });
      return { bytes: stored.bytes, contentType: record.contentType };
    });

    const remove = Effect.fn("ImageStore.remove")(function* (ownerId: string, id: string) {
      const removed = yield* repository.remove(id, ownerId);
      if (!removed) return yield* new ImageNotFoundError({ id });
      yield* bucket.remove(keyOf(id));
    });

    // A pack may only name pictures its owner stored, so nobody borrows another user's ids.
    const requireOwned = Effect.fn("ImageStore.requireOwned")(function* (
      ownerId: string,
      ids: ReadonlyArray<string>,
    ) {
      const owned = new Set(yield* repository.ownedIds(ownerId, ids));
      const missing = ids.find((id) => !owned.has(id));
      if (missing !== undefined) return yield* new ImageNotFoundError({ id: missing });
    });

    return { put, generate, fromUrl, read, remove, requireOwned };
  }),
}) {
  static readonly layer = Layer.effect(ImageStore, ImageStore.make);
}
