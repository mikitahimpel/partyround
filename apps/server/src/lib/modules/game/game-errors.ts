import { Data } from "effect";

export class GameNotFoundError extends Data.TaggedError("GameNotFoundError")<{}> {}
export class GameNotStartedError extends Data.TaggedError("GameNotStartedError")<{}> {}
export class AiGenerationError extends Data.TaggedError("AiGenerationError")<{
  readonly message: string;
  readonly attempt: number;
}> {}
