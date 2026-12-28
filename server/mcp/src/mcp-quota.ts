import { Clock, Context, Effect, Layer, Ref } from "effect";
import { type AiQuotaState, consumeQuota } from "@partyround/server-room-contract";
import { McpRateLimited } from "./mcp-errors";

const TEN_MINUTES_MS = 10 * 60 * 1000;

// Generous enough for Claude to prepare several game nights in one go (each night is a few
// dozen calls), tight enough that a runaway agent loop stops within minutes.
export const MCP_QUOTAS = {
  requests: { limit: 600, windowMs: TEN_MINUTES_MS },
  writes: { limit: 120, windowMs: TEN_MINUTES_MS },
} as const;

export type McpQuotaBucket = keyof typeof MCP_QUOTAS;

type QuotaStates = Partial<Record<McpQuotaBucket, AiQuotaState>>;

/**
 * Per-user MCP rate limits, counted like the AI quotas. The MCP Durable Object is per user, so
 * the counters live in its memory and one instance serves one user.
 */
export class McpQuota extends Context.Service<McpQuota>()("McpQuota", {
  make: Effect.gen(function* () {
    const states = yield* Ref.make<QuotaStates>({});

    const consume = Effect.fn("McpQuota.consume")(function* (bucket: McpQuotaBucket) {
      const now = yield* Clock.currentTimeMillis;
      const current = yield* Ref.get(states);
      const decision = consumeQuota(current[bucket], MCP_QUOTAS[bucket], now);
      yield* Ref.set(states, { ...current, [bucket]: decision.state });
      if (!decision.allowed) {
        const retryAfterSeconds = decision.retryAfterSeconds;
        return yield* new McpRateLimited({ bucket, retryAfterSeconds });
      }
    });

    return { consume };
  }),
}) {
  static readonly layer = Layer.effect(McpQuota, McpQuota.make);
}
