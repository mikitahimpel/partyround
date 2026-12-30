import { describe, expect, it } from "vitest";
import { fromHex, oklch, toCss, toHex } from "./oklch.ts";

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

  it("reads hex back to the same hex", () => {
    for (const hex of [
      "#0f0d0b",
      "#f3ecdf",
      "#1d2a2a",
      "#2f8f8f",
      "#ffffff",
      "#000000",
      "#c9962e80",
    ]) {
      expect(toHex(fromHex(hex))).toBe(hex);
    }
  });

  it("reads a grey without a hue", () => {
    expect(fromHex("#808080").h).toBe(0);
  });
});
