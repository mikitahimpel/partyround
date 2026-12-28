import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import {
  ImageBucket,
  ImageStorageError,
  type ImageBucketShape,
} from "@partyround/server-images-contract";
import {
  ImageFetcher,
  imageGeneratorGemini,
  type ImageModelConfig,
} from "@partyround/server-images";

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

/** Picture bytes in the Worker's `IMAGES` R2 bucket. */
export const imageBucketFromR2 = (bucket: R2Bucket) => Layer.succeed(ImageBucket, fromR2(bucket));

/** MCP's `upload_image` downloads over fetch, following redirects itself. */
export const imageFetcherLive = ImageFetcher.layer.pipe(
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(ImageFetcher.manualRedirects),
);

export const imageGeneratorGeminiLive = (config: ImageModelConfig) =>
  imageGeneratorGemini(config).pipe(Layer.provide(FetchHttpClient.layer));
