import { Data } from "effect";

export class RoomNotFoundError extends Data.TaggedError("RoomNotFoundError")<{
  readonly code: string;
}> {}

export class RoomFullError extends Data.TaggedError("RoomFullError")<{
  readonly code: string;
}> {}

export class RoomNotAcceptingPlayersError extends Data.TaggedError("RoomNotAcceptingPlayersError")<{
  readonly code: string;
  readonly status?: string;
}> {}

export class AiRateLimitError extends Data.TaggedError("AiRateLimitError")<{
  readonly retryAfterSeconds: number;
}> {}
