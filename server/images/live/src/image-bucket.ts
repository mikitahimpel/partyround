import { Context, Effect, Layer } from "effect";
import { ImageStorageError } from "./image-errors";

export interface StoredBytes {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

type ImageBucketShape = {
  readonly put: (key: string, object: StoredBytes) => Effect.Effect<void, ImageStorageError>;
  readonly get: (key: string) => Effect.Effect<StoredBytes | undefined, ImageStorageError>;
  readonly remove: (key: string) => Effect.Effect<void, ImageStorageError>;
};

const storageError = (cause: unknown) => new ImageStorageError({ message: String(cause) });

const fromR2 = (bucket: R2Bucket): ImageBucketShape => ({
  put: (key, object) =>
    Effect.tryPromise({
      try: () =>
        bucket.put(key, object.bytes, { httpMetadata: { contentType: object.contentType } }),
      catch: storageError,
    }).pipe(Effect.asVoid),
  get: (key) =>
    Effect.tryPromise({
      try: async () => {
        const object = await bucket.get(key);
        if (object === null) return undefined;
        const bytes = new Uint8Array(await object.arrayBuffer());
        return { bytes, contentType: object.httpMetadata?.contentType ?? "" };
      },
      catch: storageError,
    }),
  remove: (key) => Effect.tryPromise({ try: () => bucket.delete(key), catch: storageError }),
});

/** Where picture bytes live: the `IMAGES` R2 bucket in the Worker, a map in tests. */
export class ImageBucket extends Context.Service<ImageBucket, ImageBucketShape>()("ImageBucket") {
  static readonly fromR2 = (bucket: R2Bucket) => Layer.succeed(ImageBucket, fromR2(bucket));
}
