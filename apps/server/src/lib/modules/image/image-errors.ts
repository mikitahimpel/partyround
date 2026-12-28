import { Schema } from "effect";

/** The bytes are not a picture we keep: wrong type, too large, cut short or oddly sized. */
export class ImageRejectedError extends Schema.TaggedError<ImageRejectedError>()(
  "ImageRejectedError",
  { message: Schema.String },
) {}

export class ImageNotFoundError extends Schema.TaggedError<ImageNotFoundError>()(
  "ImageNotFoundError",
  { id: Schema.String },
) {}

/** A public URL could not be fetched safely: refused address, timeout, error or wrong size. */
export class ImageFetchError extends Schema.TaggedError<ImageFetchError>()("ImageFetchError", {
  message: Schema.String,
}) {}

export class ImageGenerationError extends Schema.TaggedError<ImageGenerationError>()(
  "ImageGenerationError",
  { message: Schema.String },
) {}

/** R2 failed to store, read or delete bytes. */
export class ImageStorageError extends Schema.TaggedError<ImageStorageError>()(
  "ImageStorageError",
  { message: Schema.String },
) {}
