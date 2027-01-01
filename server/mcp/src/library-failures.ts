import { Effect, Match, Schema } from "effect";
import { ImageFetchError, ImageRejectedError } from "@partyround/server-images-contract";
import {
  GameNightNotFoundError,
  LibraryRejectedError,
  PackInUseError,
  PackNotFoundError,
} from "@partyround/server-library-contract";
import {
  RoomGatewayError,
  RoomNotFoundError,
  RoomPackRefusedError,
} from "@partyround/server-room-contract";
import {
  LibraryToolFailure,
  McpItemNotFound,
  McpRateLimited,
  McpRequestRejected,
} from "./mcp-errors";

const ExplainedError = Schema.Union([
  PackNotFoundError,
  GameNightNotFoundError,
  PackInUseError,
  LibraryRejectedError,
  McpRateLimited,
  ImageRejectedError,
  ImageFetchError,
  RoomNotFoundError,
  RoomPackRefusedError,
  RoomGatewayError,
]);
type ExplainedError = typeof ExplainedError.Type;

const isToolFailure = Schema.is(LibraryToolFailure);
const isExplained = Schema.is(ExplainedError);

const explain = (error: ExplainedError): LibraryToolFailure =>
  Match.valueTags(error, {
    PackNotFoundError: ({ id }) =>
      new McpItemNotFound({ message: `No pack "${id}" in this account` }),
    GameNightNotFoundError: ({ id }) =>
      new McpItemNotFound({ message: `No game night "${id}" in this account` }),
    PackInUseError: ({ id }) =>
      new McpRequestRejected({
        message: `A game night plays pack "${id}"; take it out of the night first`,
      }),
    LibraryRejectedError: ({ message }) => new McpRequestRejected({ message }),
    ImageRejectedError: ({ message }) => new McpRequestRejected({ message }),
    ImageFetchError: ({ message }) =>
      new McpRequestRejected({ message: `Could not fetch the picture: ${message}` }),
    RoomNotFoundError: ({ code }) =>
      new McpItemNotFound({ message: `No room "${code}" in this account` }),
    RoomPackRefusedError: ({ message }) => new McpRequestRejected({ message }),
    RoomGatewayError: () =>
      new McpRequestRejected({ message: "The room did not answer; try again in a moment" }),
    McpRateLimited: ({ retryAfterSeconds }) =>
      new McpRequestRejected({
        message: `Too many changes; try again in ${retryAfterSeconds} seconds`,
      }),
  });

const toFailure = (error: unknown) => {
  if (isToolFailure(error)) return Effect.fail(error);
  if (isExplained(error)) return Effect.fail(explain(error));
  return Effect.die(error);
};

/**
 * Turns the library's domain failures into tool errors Claude can act on, and anything else
 * (storage, rooms) into an internal error the MCP server reports without details.
 */
export const asToolOutcome = <A, E, R>(
  effect: Effect.Effect<A, E, R>,
): Effect.Effect<A, LibraryToolFailure, R> => Effect.catch(effect, toFailure);
