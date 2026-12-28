import { Effect, Option } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { builtInDeck } from "@partyround/game-signal";
import { PartyRoundApi } from "@partyround/protocol";
import { ServiceUnavailable } from "@partyround/protocol-http";
import { type SignalDeckPayload, type SignalDeckResult } from "@partyround/protocol-room";
import { AiGateway } from "@partyround/server-ai-contract";
import { AiQuota, type AiQuotaAction, RoomService } from "@partyround/server-room-contract";
import { toApiError } from "./api-errors";
import { requireOwnedRoom } from "./room-access";

const DEFAULT_LOCALE = "en";

const notConfigured = new ServiceUnavailable({ message: "AI provider not configured" });

export const AiHandlersLive = HttpApiBuilder.group(PartyRoundApi, "ai", (handlers) =>
  Effect.gen(function* () {
    const gateway = yield* AiGateway;
    const quota = yield* AiQuota;
    const rooms = yield* RoomService;

    const authorize = Effect.fn("authorizeAiRequest")(function* (
      code: string,
      action: AiQuotaAction,
    ) {
      const operations = yield* Option.match(gateway.operations, {
        onNone: () => Effect.fail(notConfigured),
        onSome: Effect.succeed,
      });
      const { user } = yield* requireOwnedRoom(rooms, code);
      yield* quota.consume(user.id, action);
      return { operations, user };
    });

    const builtIn = (payload: SignalDeckPayload): SignalDeckResult => ({
      deck: builtInDeck(payload.locale ?? DEFAULT_LOCALE),
      source: "built-in",
    });

    // A missing provider or a failed generation still leaves the room with a deck to play.
    const signalDeck = Effect.fn("signalDeck")(function* (
      code: string,
      payload: SignalDeckPayload,
    ) {
      const { user } = yield* requireOwnedRoom(rooms, code);
      if (Option.isNone(gateway.operations)) return builtIn(payload);
      yield* quota.consume(user.id, "signal-deck");
      const request = { theme: payload.theme, locale: payload.locale ?? DEFAULT_LOCALE };
      return yield* gateway.operations.value.generateSignalDeck(request).pipe(
        Effect.map((deck): SignalDeckResult => ({ deck, source: "ai" })),
        Effect.catchTag("AiGenerationError", () => Effect.succeed(builtIn(payload))),
      );
    });

    return handlers
      .handle("suggestRoles", ({ params, payload }) =>
        Effect.gen(function* () {
          const { operations } = yield* authorize(params.code, "suggest-roles");
          return yield* operations.suggestRoles(payload.theme);
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("generateQuiz", ({ params, payload }) =>
        Effect.gen(function* () {
          const { operations, user } = yield* authorize(params.code, "generate-quiz");
          return yield* operations.draftQuiz({
            userId: user.id,
            config: payload.config,
            locale: payload.locale ?? DEFAULT_LOCALE,
          });
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("quizChat", ({ params, payload }) =>
        Effect.gen(function* () {
          const { operations } = yield* authorize(params.code, "quiz-chat");
          return yield* operations.chat({
            messages: payload.messages,
            currentQuestions: payload.currentQuestions,
            config: payload.config,
            locale: payload.locale ?? DEFAULT_LOCALE,
          });
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("signalDeck", ({ params, payload }) =>
        signalDeck(params.code, payload).pipe(Effect.catch(toApiError)),
      );
  }),
);
