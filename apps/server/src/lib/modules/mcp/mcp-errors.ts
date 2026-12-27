import { Schema } from "effect";

export class McpRateLimited extends Schema.TaggedError<McpRateLimited>()("McpRateLimited", {
  bucket: Schema.String,
  retryAfterSeconds: Schema.Int,
}) {}

/** A tool named a pack or game night this account doesn't have. */
export class McpItemNotFound extends Schema.TaggedError<McpItemNotFound>()("McpItemNotFound", {
  message: Schema.String,
}) {}

/** A tool's request was understood but refused; the message says why and how to fix it. */
export class McpRequestRejected extends Schema.TaggedError<McpRequestRejected>()(
  "McpRequestRejected",
  { message: Schema.String },
) {}

export const LibraryToolFailure = Schema.Union([McpItemNotFound, McpRequestRejected]);
export type LibraryToolFailure = typeof LibraryToolFailure.Type;
