import { describe, expect, it } from "vitest";

import { springDuration, springEasing, staggerDelay } from "./index.ts";

describe("motion", () => {
  it("runs a spring from rest to its target over its settle time", () => {
    const easing = springEasing("default");
    expect(easing(0)).toBe(0);
    expect(easing(1)).toBeCloseTo(1, 2);
    expect(springDuration("snappy")).toBeLessThan(springDuration("default"));
  });

  it("staggers a list with shrinking gaps that never drop under 15ms", () => {
    expect([0, 1, 2, 3].map(staggerDelay)).toEqual([0, 40, 75, 105]);
    expect(staggerDelay(20) - staggerDelay(19)).toBe(15);
  });
});
