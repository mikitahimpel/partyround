import { describe, expect, it } from "vitest";
import { consumeQuota, type AiQuotaState } from "./room-ai-quota";

describe("AI quota", () => {
  it("rejects requests after the bounded limit until the window resets", () => {
    const config = { limit: 2, windowMs: 10_000 };
    let state: AiQuotaState | undefined;

    const first = consumeQuota(state, config, 1_000);
    expect(first.allowed).toBe(true);
    state = first.state;

    const second = consumeQuota(state, config, 1_001);
    expect(second.allowed).toBe(true);
    state = second.state;

    const blocked = consumeQuota(state, config, 1_002);
    expect(blocked).toMatchObject({ allowed: false, retryAfterSeconds: 10 });

    const reset = consumeQuota(state, config, 11_000);
    expect(reset).toMatchObject({ allowed: true, state: { count: 1, resetAt: 21_000 } });
  });
});
