import { describe, expect, it } from "vitest";
import { springProgress, springSettleMs, springToCssEasing } from "./spring.ts";

const criticallyDamped = { damping: 1, response: 0.35 };
const bouncy = { damping: 0.8, response: 0.4 };

describe("spring", () => {
  it("starts at rest and reaches its target", () => {
    expect(springProgress(criticallyDamped, 0)).toBe(0);
    expect(springProgress(criticallyDamped, springSettleMs(criticallyDamped))).toBeCloseTo(1, 2);
  });

  it("overshoots only when under-damped", () => {
    const samples = (spring: typeof bouncy) =>
      Array.from({ length: 1000 }, (_, ms) => springProgress(spring, ms));
    expect(Math.max(...samples(criticallyDamped))).toBeLessThanOrEqual(1);
    expect(Math.max(...samples(bouncy))).toBeGreaterThan(1);
  });

  it("settles faster with a shorter response", () => {
    const snappy = { damping: 1, response: 0.25 };
    expect(springSettleMs(snappy)).toBeLessThan(springSettleMs(criticallyDamped));
  });

  it("produces a CSS linear() curve from 0 to 1", () => {
    const easing = springToCssEasing(criticallyDamped);
    expect(easing.startsWith("linear(0, ")).toBe(true);
    expect(easing.endsWith(", 1)")).toBe(true);
  });
});
