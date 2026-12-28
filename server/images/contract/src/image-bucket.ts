import { Context, type Effect } from "effect";
import type { ImageStorageError } from "./image-errors";

export interface StoredBytes {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

export type ImageBucketShape = {
  readonly put: (key: string, object: StoredBytes) => Effect.Effect<void, ImageStorageError>;
  readonly get: (key: string) => Effect.Effect<StoredBytes | undefined, ImageStorageError>;
  readonly remove: (key: string) => Effect.Effect<void, ImageStorageError>;
};

/** Where picture bytes live: the `IMAGES` R2 bucket in the Worker, a map in tests. */
export class ImageBucket extends Context.Service<ImageBucket, ImageBucketShape>()(
  "ImageBucket",
) {}
