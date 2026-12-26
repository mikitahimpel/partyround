import { describe, expect, it } from "@effect/vitest";

import { playerColor, seatColors, tvColors } from "./colors.ts";
import { reanimatedSpring } from "./focus.ts";
import { answerColor, answerColors, stageColors } from "./stage.ts";
import { stageType, TV_MIN_FONT_SIZE } from "./stage-type.ts";

const HEX_COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/;

describe("tv theme", () => {
  it("never sets stage type below the tvOS minimum", () => {
    const sizes = Object.values(stageType).map((style) => style.fontSize);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(TV_MIN_FONT_SIZE);
  });

  it("sets big headings tight and small labels open", () => {
    expect(stageType.headline.letterSpacing).toBeLessThan(0);
    expect(stageType.eyebrow.letterSpacing).toBeGreaterThan(0);
  });

  it("uses hex colours throughout", () => {
    const colors = [
      ...Object.values(tvColors),
      ...Object.values(stageColors),
      ...seatColors,
      ...answerColors,
    ];
    expect(colors.every((color) => HEX_COLOR.test(color))).toBe(true);
  });

  it("cycles answer colours past the fourth answer", () => {
    expect(answerColor(4)).toBe(answerColors[0]);
  });

  it("gives a player the colour of their seat", () => {
    const seats = [{ playerId: "a" }, { playerId: "b" }];
    expect(playerColor(seats, "b")).toBe(seatColors[1]);
    expect(playerColor(seats, "missing")).toBe(seatColors[0]);
  });

  it("maps token springs to Reanimated's duration and damping ratio", () => {
    expect(reanimatedSpring({ damping: 0.8, response: 0.4 })).toEqual({
      dampingRatio: 0.8,
      duration: 400,
    });
  });
});
