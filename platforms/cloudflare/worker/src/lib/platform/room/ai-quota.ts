import { Effect, Layer, Schema } from "effect";
import { WorkerEnv } from "../../runtime/worker-env";
import {
  AiQuota,
  AiRateLimitError,
  RoomGatewayError,
  type AiQuotaAction,
} from "@partyround/server-room-contract";

const QUOTA_ORIGIN = "https://room.internal";
const RATE_LIMITED_STATUS = 429;
const DEFAULT_RETRY_AFTER_SECONDS = 60;
const MIN_RETRY_AFTER_SECONDS = 1;

const RateLimitAnswer = Schema.Struct({ retryAfterSeconds: Schema.optional(Schema.Number) });

const quotaError = (message: string) => (cause: unknown) =>
  new RoomGatewayError({ message, cause });

const readRetryAfter = (response: Response) =>
  Effect.tryPromise(() => response.json()).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(RateLimitAnswer)),
    Effect.map((answer) => answer.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS),
    Effect.orElseSucceed(() => DEFAULT_RETRY_AFTER_SECONDS),
    Effect.map((seconds) => Math.max(MIN_RETRY_AFTER_SECONDS, Math.ceil(seconds))),
  );

/** Counts AI calls per user in that user's quota Durable Object. */
export const AiQuotaLive = Layer.effect(
    AiQuota,
    Effect.gen(function* () {
      const env = yield* WorkerEnv;

      const consume = Effect.fn("AiQuota.consume")(function* (
        userId: string,
        action: AiQuotaAction,
      ) {
        const stub = env.ROOM_DO.get(env.ROOM_DO.idFromName(`ai-quota:${userId}`));
        const url = new URL(`/internal/ai-quota/${action}`, QUOTA_ORIGIN);
        const response = yield* Effect.tryPromise({
          try: () => stub.fetch(new Request(url, { method: "POST" })),
          catch: quotaError("AI quota is unreachable"),
        });
        if (response.status === RATE_LIMITED_STATUS) {
          const retryAfterSeconds = yield* readRetryAfter(response);
          return yield* new AiRateLimitError({ retryAfterSeconds });
        }
        if (!response.ok) {
          return yield* new RoomGatewayError({
            message: `AI quota check failed with ${response.status}`,
          });
        }
      });

      return AiQuota.of({ consume });
    }),
  );
