import { Data } from "effect";

export class RoomNotFoundError extends Data.TaggedError("RoomNotFoundError")<{
  readonly code: string;
}> {}

export class RoomFullError extends Data.TaggedError("RoomFullError")<{
  readonly code: string;
}> {}
