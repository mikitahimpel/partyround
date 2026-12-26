import { Schema } from "effect";

export class GameNotFoundError extends Schema.TaggedError<GameNotFoundError>()(
  "GameNotFoundError",
  {},
) {}

export class GameNotStartedError extends Schema.TaggedError<GameNotStartedError>()(
  "GameNotStartedError",
  {},
) {}

export class AiGenerationError extends Schema.TaggedError<AiGenerationError>()(
  "AiGenerationError",
  {
    message: Schema.String,
    attempt: Schema.Number,
  },
) {}
