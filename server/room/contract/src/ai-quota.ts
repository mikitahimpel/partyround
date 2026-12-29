import { Context, type Effect } from "effect";
import type { AiRateLimitError, RoomGatewayError } from "./room-errors";

export type AiQuotaAction =
  | "suggest-roles"
  | "generate-quiz"
  | "quiz-chat"
  | "signal-deck"
  | "pack-interview"
  | "generate-image";

export type AiQuotaShape = {
  readonly consume: (
    userId: string,
    action: AiQuotaAction,
  ) => Effect.Effect<void, AiRateLimitError | RoomGatewayError>;
};

export class AiQuota extends Context.Service<AiQuota, AiQuotaShape>()("AiQuota") {}
