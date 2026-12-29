import { Schema } from "effect";
import { RejectionReason } from "@partyround/game-sdk";

export class RoomNotFoundError extends Schema.TaggedError<RoomNotFoundError>()(
  "RoomNotFoundError",
  { code: Schema.String },
) {}

export class RoomFullError extends Schema.TaggedError<RoomFullError>()("RoomFullError", {
  code: Schema.String,
}) {}

export class RoomNotAcceptingPlayersError extends Schema.TaggedError<RoomNotAcceptingPlayersError>()(
  "RoomNotAcceptingPlayersError",
  {
    code: Schema.String,
    status: Schema.optional(Schema.String),
  },
) {}

export class RoomGameInProgressError extends Schema.TaggedError<RoomGameInProgressError>()(
  "RoomGameInProgressError",
  { code: Schema.String },
) {}

export class AiRateLimitError extends Schema.TaggedError<AiRateLimitError>()("AiRateLimitError", {
  retryAfterSeconds: Schema.Number,
}) {}

export class RoomAccessDeniedError extends Schema.TaggedError<RoomAccessDeniedError>()(
  "RoomAccessDeniedError",
  { message: Schema.String },
) {}

export class RoomGatewayError extends Schema.TaggedError<RoomGatewayError>()("RoomGatewayError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

export class RoomPackRefusedError extends Schema.TaggedError<RoomPackRefusedError>()(
  "RoomPackRefusedError",
  { message: Schema.String },
) {}

/** The room turned a host step down: the wrong moment, not enough players, nobody ready. */
export class RoomStepRefusedError extends Schema.TaggedError<RoomStepRefusedError>()(
  "RoomStepRefusedError",
  { reason: RejectionReason, message: Schema.String },
) {}

/** The room could not read a host step: the sender is broken, so it is not worth explaining. */
export class RoomStepMalformedError extends Schema.TaggedError<RoomStepMalformedError>()(
  "RoomStepMalformedError",
  { message: Schema.String },
) {}

export class GameNotFoundError extends Schema.TaggedError<GameNotFoundError>()(
  "GameNotFoundError",
  {},
) {}

export class GameNotStartedError extends Schema.TaggedError<GameNotStartedError>()(
  "GameNotStartedError",
  {},
) {}
