import { Effect, Option } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi, ServiceUnavailable } from "@partyround/protocol";
import { AiGateway } from "../modules/game";
import { AiQuota, type AiQuotaAction, RoomService } from "../modules/room";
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
      );
  }),
);
