import { describe, expect, it } from "vitest";
import { interTracking, typeScale } from "./typography.ts";

describe("typography", () => {
  it("tightens tracking as type grows", () => {
    expect(interTracking(12)).toBeGreaterThan(interTracking(16));
    expect(interTracking(40)).toBeLessThan(-0.02);
  });

  it("keeps every line height on the 2px half grid", () => {
    for (const style of Object.values(typeScale)) {
      expect(style.lineHeightPx % 2).toBe(0);
    }
  });
});
