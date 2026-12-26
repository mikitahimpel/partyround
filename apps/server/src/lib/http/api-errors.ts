import { Cause, Effect, Match } from "effect";
import {
  type ApiError,
  Conflict,
  Forbidden,
  Internal,
  isApiError,
  NotFound,
  RateLimited,
  Unauthorized,
} from "@partyround/protocol";
import type { DatabaseError } from "@partyround/db";
import type { AuthError, UnauthorizedError } from "../modules/auth";
import type {
  DisplayNotFoundError,
  PairingCodeNotFoundError,
  PairingRejected,
} from "../modules/display";
import type { AiGenerationError, GameNotFoundError } from "../modules/game";
import type {
  AiRateLimitError,
  RoomAccessDeniedError,
  RoomFullError,
  RoomGatewayError,
  RoomNotAcceptingPlayersError,
  RoomNotFoundError,
} from "../modules/room";

export type DomainError =
  | AuthError
  | UnauthorizedError
  | RoomAccessDeniedError
  | RoomNotFoundError
  | GameNotFoundError
  | RoomFullError
  | RoomNotAcceptingPlayersError
  | AiRateLimitError
  | DatabaseError
  | AiGenerationError
  | RoomGatewayError
  | DisplayNotFoundError
  | PairingCodeNotFoundError
  | PairingRejected;

const INTERNAL_MESSAGE = "Internal server error";

const internal = (error: DomainError) => {
  const correlationId = crypto.randomUUID();
  return Effect.logError("Request failed", Cause.fail(error)).pipe(
    Effect.annotateLogs({ correlationId, errorTag: error._tag }),
    Effect.andThen(Effect.fail(new Internal({ message: INTERNAL_MESSAGE, correlationId }))),
  );
};

const translate = Match.type<DomainError>().pipe(
  Match.tagsExhaustive({
    AuthError: () => Effect.fail(new Unauthorized({ message: "Not authenticated" })),
    UnauthorizedError: (error) => Effect.fail(new Unauthorized({ message: error.message })),
    RoomAccessDeniedError: (error) => Effect.fail(new Forbidden({ message: error.message })),
    RoomNotFoundError: () => Effect.fail(new NotFound({ message: "Room not found" })),
    GameNotFoundError: () => Effect.fail(new NotFound({ message: "Game not found" })),
    RoomFullError: () => Effect.fail(new Conflict({ message: "Room is full" })),
    RoomNotAcceptingPlayersError: () =>
      Effect.fail(new Conflict({ message: "Room is not accepting players" })),
    AiRateLimitError: (error) =>
      Effect.fail(
        new RateLimited({
          message: "Too many AI requests",
          retryAfterSeconds: Math.max(1, Math.ceil(error.retryAfterSeconds)),
        }),
      ),
    DisplayNotFoundError: () => Effect.fail(new NotFound({ message: "Display not found" })),
    PairingCodeNotFoundError: () =>
      Effect.fail(new NotFound({ message: "Pairing code not found" })),
    PairingRejected: (error) => Effect.fail(new Conflict({ message: error.message })),
    DatabaseError: internal,
    AiGenerationError: internal,
    RoomGatewayError: internal,
  }),
);

export const toApiError = (error: DomainError | ApiError): Effect.Effect<never, ApiError> =>
  isApiError(error) ? Effect.fail(error) : translate(error);
