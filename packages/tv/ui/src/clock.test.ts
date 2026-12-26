import { describe, expect, it } from "@effect/vitest";

import { clockLabel, secondsUntil } from "./clock.ts";

describe("clock", () => {
  it("rounds what is left up to whole seconds and stops at zero", () => {
    expect(secondsUntil(10_000, 8_200)).toBe(2);
    expect(secondsUntil(10_000, 12_000)).toBe(0);
  });

  it("formats minutes and padded seconds", () => {
    expect(clockLabel(5)).toBe("0:05");
    expect(clockLabel(125)).toBe("2:05");
  });
});
