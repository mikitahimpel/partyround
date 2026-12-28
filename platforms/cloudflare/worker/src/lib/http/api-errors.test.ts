import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { DatabaseError } from "@partyround/server-db";
import { NotFound, ServiceUnavailable } from "@partyround/protocol-http";
import { AiGenerationError } from "@partyround/server-ai-contract";
import { RoomNotFoundError } from "@partyround/server-room-contract";
import { toApiError } from "./api-errors";

describe("toApiError", () => {
  it.effect("hides internal failures behind a correlation id", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(toApiError(new DatabaseError({ message: "SQL leaked" })));
      expect(error._tag).toBe("Internal");
      expect(error.message).toBe("Internal server error");
      expect(error).toHaveProperty("correlationId");
    }),
  );

  it.effect("maps expected domain failures to their status error", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(toApiError(new RoomNotFoundError({ code: "X" })));
      expect(error).toEqual(new NotFound({ message: "Room not found" }));
    }),
  );

  it.effect("reports a failing AI provider as unavailable, without its reason", () =>
    Effect.gen(function* () {
      const failure = new AiGenerationError({ message: "credits are depleted", attempt: 1 });
      const error = yield* Effect.flip(toApiError(failure));
      expect(error).toEqual(
        new ServiceUnavailable({
          message: "The AI helper is unavailable right now; try again later",
        }),
      );
    }),
  );

  it.effect("passes API errors through", () =>
    Effect.gen(function* () {
      const notFound = new NotFound({ message: "Not found" });
      expect(yield* Effect.flip(toApiError(notFound))).toBe(notFound);
    }),
  );
});
