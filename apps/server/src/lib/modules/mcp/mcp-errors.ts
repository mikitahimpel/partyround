import { Schema } from "effect";

export class McpRateLimited extends Schema.TaggedError<McpRateLimited>()("McpRateLimited", {
  bucket: Schema.String,
  retryAfterSeconds: Schema.Int,
}) {}
