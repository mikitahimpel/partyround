import { describe, expect, it } from "vitest";
import { signedPoints, totalPoints } from "./points";

describe("signedPoints", () => {
  it("signs a gain and a loss, and leaves nothing as zero", () => {
    expect(signedPoints(200)).toBe("+200");
    expect(signedPoints(-200)).toBe("−200");
    expect(signedPoints(0)).toBe("0");
  });
});

describe("totalPoints", () => {
  it("prints a score below zero with the same minus as a loss, and no plus above it", () => {
    expect(totalPoints(1200)).toBe("1200");
    expect(totalPoints(-300)).toBe("−300");
    expect(totalPoints(0)).toBe("0");
  });
});
