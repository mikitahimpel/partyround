import { describe, expect, it } from "@effect/vitest";
import { Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import { MCP_QUOTAS, McpQuota } from "./mcp-quota";

const consumeWrites = (times: number) =>
  McpQuota.use((quota) =>
    Effect.forEach(Array.from({ length: times }), () => quota.consume("writes"), { discard: true }),
  );

describe("McpQuota", () => {
  it.effect("allows the bucket's limit, then answers with the wait until the window resets", () =>
    Effect.gen(function* () {
      yield* consumeWrites(MCP_QUOTAS.writes.limit);
      const limited = yield* McpQuota.use((quota) => quota.consume("writes")).pipe(Effect.flip);

      expect(limited.retryAfterSeconds).toBe(MCP_QUOTAS.writes.windowMs / 1000);

      yield* TestClock.adjust(Duration.millis(MCP_QUOTAS.writes.windowMs));
      yield* McpQuota.use((quota) => quota.consume("writes"));
    }).pipe(Effect.provide(McpQuota.layer)),
  );

  it.effect("counts each bucket on its own", () =>
    Effect.gen(function* () {
      yield* consumeWrites(MCP_QUOTAS.writes.limit);
      yield* McpQuota.use((quota) => quota.consume("requests"));
    }).pipe(Effect.provide(McpQuota.layer)),
  );
});
