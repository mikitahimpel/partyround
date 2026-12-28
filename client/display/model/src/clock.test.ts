import { describe, expect, it } from "@effect/vitest";

import { clockLabel, countdownLabel, secondsUntil } from "./clock.ts";

describe("clock", () => {
  it("rounds what is left up to whole seconds and stops at zero", () => {
    expect(secondsUntil(10_000, 8_200)).toBe(2);
    expect(secondsUntil(10_000, 12_000)).toBe(0);
  });

  it("formats minutes and padded seconds", () => {
    expect(clockLabel(5)).toBe("0:05");
    expect(clockLabel(125)).toBe("2:05");
  });

  it("counts down to go, never to zero", () => {
    expect(countdownLabel(3, "en")).toBe("3");
    expect(countdownLabel(0, "en")).toBe("Go!");
    expect(countdownLabel(0, "ru")).toBe("Старт!");
  });
});
