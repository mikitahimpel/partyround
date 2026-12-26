import { typeScale } from "@partyround/design-tokens";
import { describe, expect, it } from "@effect/vitest";

import { playerColor, seatColors, tvColors } from "./colors.ts";
import { reanimatedSpring } from "./focus.ts";
import { TV_MIN_FONT_SIZE, TV_TYPE_SCALE, tvTypeScale } from "./typography.ts";

const HEX_COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/;

describe("tv theme", () => {
  it("doubles the web type scale and never goes below the tvOS minimum", () => {
    expect(tvTypeScale.display.fontSize).toBe(typeScale.display.sizePx * TV_TYPE_SCALE);
    const sizes = Object.values(tvTypeScale).map((style) => style.fontSize);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(TV_MIN_FONT_SIZE);
  });

  it("uses weights React Native can render", () => {
    expect(tvTypeScale.display.fontWeight).toBe("700");
    expect(tvTypeScale.body.fontWeight).toBe("400");
  });

  it("converts every colour token to hex", () => {
    const colors = [...Object.values(tvColors), ...seatColors];
    expect(colors.every((color) => HEX_COLOR.test(color))).toBe(true);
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
