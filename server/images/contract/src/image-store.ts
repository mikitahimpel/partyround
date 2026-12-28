import { Context, type Effect } from "effect";
import type { ImageSource, StoredImage } from "@partyround/protocol-images";
import type { DatabaseError } from "@partyround/server-db";
import type { StoredBytes } from "./image-bucket";
import type {
  ImageFetchError,
  ImageGenerationError,
  ImageNotFoundError,
  ImageRejectedError,
  ImageStorageError,
} from "./image-errors";

export interface NewImage {
  readonly bytes: Uint8Array;
  readonly source: ImageSource;
  readonly alt?: string | undefined;
  readonly declaredType?: string | undefined;
}

type StoreFailure = ImageRejectedError | ImageStorageError | DatabaseError;

export type ImageStoreShape = {
  readonly put: (ownerId: string, image: NewImage) => Effect.Effect<StoredImage, StoreFailure>;
  readonly generate: (
    ownerId: string,
    prompt: string,
    alt: string | undefined,
  ) => Effect.Effect<StoredImage, ImageGenerationError | StoreFailure>;
  readonly fromUrl: (
    ownerId: string,
    url: string,
    alt: string | undefined,
  ) => Effect.Effect<StoredImage, ImageFetchError | StoreFailure>;
  readonly read: (
    id: string,
  ) => Effect.Effect<StoredBytes, ImageNotFoundError | ImageStorageError | DatabaseError>;
  readonly remove: (
    ownerId: string,
    id: string,
  ) => Effect.Effect<void, ImageNotFoundError | ImageStorageError | DatabaseError>;
  /** A pack may only name pictures its owner stored, so nobody borrows another user's ids. */
  readonly requireOwned: (
    ownerId: string,
    ids: ReadonlyArray<string>,
  ) => Effect.Effect<void, ImageNotFoundError | ImageStorageError | DatabaseError>;
};

/** Pictures for packs: checked bytes in the bucket, their records in the database. */
export class ImageStore extends Context.Service<ImageStore, ImageStoreShape>()("ImageStore") {}
