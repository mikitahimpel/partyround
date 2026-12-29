import { Cause, Effect, Match } from "effect";
import {
  type ApiError,
  Conflict,
  Forbidden,
  GameInProgress,
  Internal,
  isApiError,
  NotFound,
  RateLimited,
  ServiceUnavailable,
  Unauthorized,
  Validation,
} from "@partyround/protocol-http";
import type { DatabaseError } from "@partyround/server-db";
import {
  type AuthError,
  type EmailAlreadyVerifiedError,
  type EmailUnavailableError,
  type LastSignInMethodError,
  type PasswordAlreadySetError,
  type SignInMethodNotFoundError,
  type UnauthorizedError,
} from "@partyround/server-auth";
import {
  type DisplayNotFoundError,
  type DisplayNotHostError,
  type PairingCodeNotFoundError,
  type PairingRejected,
} from "@partyround/server-display";
import { type AiGenerationError } from "@partyround/server-ai-contract";
import { type GameNotFoundError } from "@partyround/server-room-contract";
import {
  type ImageFetchError,
  type ImageGenerationError,
  type ImageNotFoundError,
  type ImageRejectedError,
  type ImageStorageError,
} from "@partyround/server-images-contract";
import { type ConnectedAppNotFoundError } from "@partyround/server-auth";
import {
  type GameNightNotFoundError,
  type LibraryRejectedError,
  type PackInUseError,
  type PackNotFoundError,
  type StoredItemCorruptError,
} from "@partyround/server-library-contract";
import {
  type AiRateLimitError,
  type RoomAccessDeniedError,
  type RoomFullError,
  type RoomGameInProgressError,
  type RoomGatewayError,
  type RoomNotAcceptingPlayersError,
  type RoomNotFoundError,
  type RoomPackRefusedError,
  type RoomStepRefusedError,
} from "@partyround/server-room-contract";

export type DomainError =
  | AuthError
  | UnauthorizedError
  | LastSignInMethodError
  | SignInMethodNotFoundError
  | PasswordAlreadySetError
  | EmailAlreadyVerifiedError
  | EmailUnavailableError
  | RoomAccessDeniedError
  | RoomNotFoundError
  | GameNotFoundError
  | RoomFullError
  | RoomGameInProgressError
  | RoomNotAcceptingPlayersError
  | AiRateLimitError
  | DatabaseError
  | AiGenerationError
  | RoomGatewayError
  | DisplayNotFoundError
  | DisplayNotHostError
  | PairingCodeNotFoundError
  | PairingRejected
  | PackNotFoundError
  | GameNightNotFoundError
  | PackInUseError
  | LibraryRejectedError
  | StoredItemCorruptError
  | RoomPackRefusedError
  | RoomStepRefusedError
  | ConnectedAppNotFoundError
  | ImageRejectedError
  | ImageNotFoundError
  | ImageFetchError
  | ImageGenerationError
  | ImageStorageError;

const INTERNAL_MESSAGE = "Internal server error";

const internal = (error: DomainError) => {
  const correlationId = crypto.randomUUID();
  return Effect.logError("Request failed", Cause.fail(error)).pipe(
    Effect.annotateLogs({ correlationId, errorTag: error._tag }),
    Effect.andThen(Effect.fail(new Internal({ message: INTERNAL_MESSAGE, correlationId }))),
  );
};

const AI_UNAVAILABLE_MESSAGE = "The AI helper is unavailable right now; try again later";

// The provider's reason (quota, billing, an outage) is for the logs, not for players.
const aiUnavailable = (error: AiGenerationError) => {
  const correlationId = crypto.randomUUID();
  return Effect.logError("AI generation failed", Cause.fail(error)).pipe(
    Effect.annotateLogs({ correlationId, errorTag: error._tag }),
    Effect.andThen(Effect.fail(new ServiceUnavailable({ message: AI_UNAVAILABLE_MESSAGE }))),
  );
};

const translate = Match.type<DomainError>().pipe(
  Match.tagsExhaustive({
    AuthError: () => Effect.fail(new Unauthorized({ message: "Not authenticated" })),
    UnauthorizedError: (error) => Effect.fail(new Unauthorized({ message: error.message })),
    LastSignInMethodError: (error) => Effect.fail(new Conflict({ message: error.message })),
    SignInMethodNotFoundError: () =>
      Effect.fail(new NotFound({ message: "Sign-in method not found" })),
    PasswordAlreadySetError: (error) => Effect.fail(new Conflict({ message: error.message })),
    EmailAlreadyVerifiedError: (error) => Effect.fail(new Conflict({ message: error.message })),
    EmailUnavailableError: (error) =>
      Effect.fail(new ServiceUnavailable({ message: error.message })),
    RoomAccessDeniedError: (error) => Effect.fail(new Forbidden({ message: error.message })),
    RoomNotFoundError: () => Effect.fail(new NotFound({ message: "Room not found" })),
    GameNotFoundError: () => Effect.fail(new NotFound({ message: "Game not found" })),
    RoomFullError: () => Effect.fail(new Conflict({ message: "Room is full" })),
    RoomGameInProgressError: () =>
      Effect.fail(new GameInProgress({ message: "The game has already started" })),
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
    DisplayNotHostError: (error) => Effect.fail(new Forbidden({ message: error.message })),
    PackNotFoundError: () => Effect.fail(new NotFound({ message: "Pack not found" })),
    GameNightNotFoundError: () => Effect.fail(new NotFound({ message: "Game night not found" })),
    PackInUseError: () =>
      Effect.fail(new Conflict({ message: "A game night plays this pack; remove it there first" })),
    LibraryRejectedError: (error) => Effect.fail(new Validation({ message: error.message })),
    RoomPackRefusedError: (error) => Effect.fail(new Conflict({ message: error.message })),
    RoomStepRefusedError: (error) => Effect.fail(new Conflict({ message: error.message })),
    StoredItemCorruptError: internal,
    ConnectedAppNotFoundError: () =>
      Effect.fail(new NotFound({ message: "Connected app not found" })),
    ImageRejectedError: (error) => Effect.fail(new Validation({ message: error.message })),
    ImageNotFoundError: () => Effect.fail(new NotFound({ message: "Image not found" })),
    ImageFetchError: (error) => Effect.fail(new Validation({ message: error.message })),
    ImageGenerationError: () =>
      Effect.fail(new ServiceUnavailable({ message: "The picture could not be drawn; try again" })),
    ImageStorageError: internal,
    DatabaseError: internal,
    AiGenerationError: aiUnavailable,
    RoomGatewayError: internal,
  }),
);

export const toApiError = (error: DomainError | ApiError): Effect.Effect<never, ApiError> =>
  isApiError(error) ? Effect.fail(error) : translate(error);
