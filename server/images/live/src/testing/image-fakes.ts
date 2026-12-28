import { Effect, Layer } from "effect";
import {
  ImageBucket,
  ImageFetchError,
  type ImageGenerator,
  type StoredBytes,
} from "@partyround/server-images-contract";
import { ImageFetcher } from "../image-fetcher";
import { imageGeneratorPlaceholder } from "../image-generator";
import { ImageRepository, type ImageRecord } from "../image-repository";
import { ImageStoreLive } from "../image-store";

export const memoryImageBucket = (objects = new Map<string, StoredBytes>()) =>
  Layer.succeed(ImageBucket, {
    put: (key, object) => Effect.sync(() => void objects.set(key, object)),
    get: (key) => Effect.sync(() => objects.get(key)),
    remove: (key) => Effect.sync(() => void objects.delete(key)),
  });

export const memoryImageRepository = (records = new Map<string, ImageRecord>()) =>
  Layer.succeed(ImageRepository, {
    insert: (image) => Effect.sync(() => void records.set(image.id, image)),
    find: (id) => Effect.sync(() => records.get(id)),
    ownedIds: (ownerId, ids) =>
      Effect.sync(() => ids.filter((id) => records.get(id)?.ownerId === ownerId)),
    remove: (id, ownerId) =>
      Effect.sync(() => records.get(id)?.ownerId === ownerId && records.delete(id)),
  });

/** Answers each known URL with its bytes; any other URL fails as unreachable. */
export const fakeImageFetcher = (pages: ReadonlyMap<string, Uint8Array> = new Map()) =>
  Layer.succeed(ImageFetcher, {
    fetch: (url) => {
      const bytes = pages.get(url);
      if (bytes === undefined) return Effect.fail(new ImageFetchError({ message: "unreachable" }));
      return Effect.succeed({ bytes, contentType: undefined });
    },
  });

type ImageFakes = {
  readonly generator?: Layer.Layer<ImageGenerator>;
  readonly fetcher?: Layer.Layer<ImageFetcher>;
  readonly records?: Map<string, ImageRecord>;
  readonly objects?: Map<string, StoredBytes>;
};

// The real ImageStore over memory storage, the placeholder model and a fake URL fetcher.
export const imageServices = (fakes: ImageFakes = {}) =>
  ImageStoreLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        memoryImageBucket(fakes.objects),
        memoryImageRepository(fakes.records),
        fakes.generator ?? imageGeneratorPlaceholder,
        fakes.fetcher ?? fakeImageFetcher(),
      ),
    ),
  );
