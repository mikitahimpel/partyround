import { Schema } from "effect";

export class PackNotFoundError extends Schema.TaggedError<PackNotFoundError>()(
  "PackNotFoundError",
  { id: Schema.String },
) {}

export class GameNightNotFoundError extends Schema.TaggedError<GameNightNotFoundError>()(
  "GameNightNotFoundError",
  { id: Schema.String },
) {}

export class PackInUseError extends Schema.TaggedError<PackInUseError>()("PackInUseError", {
  id: Schema.String,
}) {}

export class LibraryRejectedError extends Schema.TaggedError<LibraryRejectedError>()(
  "LibraryRejectedError",
  { message: Schema.String },
) {}

export class StoredItemCorruptError extends Schema.TaggedError<StoredItemCorruptError>()(
  "StoredItemCorruptError",
  { message: Schema.String },
) {}
