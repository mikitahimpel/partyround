import { describe, expect, it } from "vitest";
import { oklch, toCss, toHex } from "./oklch.ts";

describe("oklch", () => {
  it("renders CSS with and without alpha", () => {
    expect(toCss(oklch(0.5, 0.1, 40))).toBe("oklch(0.5 0.1 40)");
    expect(toCss(oklch(1, 0, 0, 0.08))).toBe("oklch(1 0 0 / 0.08)");
  });

  it("converts to sRGB hex for platforms without OKLCH", () => {
    expect(toHex(oklch(1, 0, 0))).toBe("#ffffff");
    expect(toHex(oklch(0, 0, 0))).toBe("#000000");
    expect(toHex(oklch(0.628, 0.2577, 29.23))).toBe("#ff0000");
    expect(toHex(oklch(0, 0, 0, 0.5))).toBe("#00000080");
  });
});
