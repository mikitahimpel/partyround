import { describe, expect, it } from "@effect/vitest";

import { countdown } from "./countdown.ts";

describe("countdown", () => {
  it("rounds remaining time up to whole seconds", () => {
    expect(countdown(0, 30_000, 0)).toEqual({ remainingSeconds: 30, fractionLeft: 1 });
    expect(countdown(0, 30_000, 29_001).remainingSeconds).toBe(1);
  });

  it("stays within the round when the clock is outside it", () => {
    expect(countdown(0, 30_000, 45_000)).toEqual({ remainingSeconds: 0, fractionLeft: 0 });
    expect(countdown(10_000, 40_000, 0).fractionLeft).toBe(1);
  });
});
