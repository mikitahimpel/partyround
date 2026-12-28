import { Schema } from "effect";

export class AiGenerationError extends Schema.TaggedError<AiGenerationError>()(
  "AiGenerationError",
  {
    message: Schema.String,
    attempt: Schema.Number,
  },
) {}
