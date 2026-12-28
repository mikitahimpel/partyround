import { Schema } from "effect";

const messageFields = { message: Schema.String };

export class Validation extends Schema.TaggedError<Validation>()("Validation", messageFields, {
  httpApiStatus: 400,
}) {}

export class Unauthorized extends Schema.TaggedError<Unauthorized>()(
  "Unauthorized",
  messageFields,
  { httpApiStatus: 401 },
) {}

export class Forbidden extends Schema.TaggedError<Forbidden>()("Forbidden", messageFields, {
  httpApiStatus: 403,
}) {}

export class NotFound extends Schema.TaggedError<NotFound>()("NotFound", messageFields, {
  httpApiStatus: 404,
}) {}

export class Conflict extends Schema.TaggedError<Conflict>()("Conflict", messageFields, {
  httpApiStatus: 409,
}) {}

/** A room's game is running; a new player can join once it is back in the lobby. */
export class GameInProgress extends Schema.TaggedError<GameInProgress>()(
  "GameInProgress",
  messageFields,
  { httpApiStatus: 409 },
) {}

export class RateLimited extends Schema.TaggedError<RateLimited>()(
  "RateLimited",
  { ...messageFields, retryAfterSeconds: Schema.Int },
  { httpApiStatus: 429 },
) {}

export class Internal extends Schema.TaggedError<Internal>()(
  "Internal",
  { ...messageFields, correlationId: Schema.String },
  { httpApiStatus: 500 },
) {}

export class ServiceUnavailable extends Schema.TaggedError<ServiceUnavailable>()(
  "ServiceUnavailable",
  messageFields,
  { httpApiStatus: 503 },
) {}

export const ApiErrors = [
  Validation,
  Unauthorized,
  Forbidden,
  NotFound,
  Conflict,
  GameInProgress,
  RateLimited,
  Internal,
  ServiceUnavailable,
] as const;

export const ApiError = Schema.Union(ApiErrors);
export type ApiError = typeof ApiError.Type;

export const isApiError = Schema.is(ApiError);
