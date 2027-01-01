import { describe, expect, it } from "@effect/vitest";

import { playerColor, seatColors, tvColors } from "./colors.ts";
import { answerColor, answerColors, answerInk, stageColors } from "./stage.ts";
import {
  stageType,
  TV_MIN_FONT_SIZE,
  TV_PRIMARY_MIN_SIZE,
  TV_SECONDARY_MIN_SIZE,
} from "./stage-type.ts";

const HEX_COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/;

describe("display theme", () => {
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

  it("keeps the stage's hex values now that they come from the tokens", () => {
    expect(stageColors).toMatchObject({
      ground: "#0f0d0b",
      card: "#171411",
      cream: "#f3ecdf",
      ink: "#1d2a2a",
      gold: "#c9962e",
      live: "#5fc98a",
    });
    expect(answerColors).toEqual(["#2f8f8f", "#e2643f", "#c9962e", "#3c6f9e"]);
  });

  it("cycles answer colours past the fourth answer", () => {
    expect(answerColor(4)).toBe(answerColors[0]);
  });

  it("gives a player the colour of their seat", () => {
    const seats = [{ playerId: "a" }, { playerId: "b" }];
    expect(playerColor(seats, "b")).toBe(seatColors[1]);
    expect(playerColor(seats, "missing")).toBe(seatColors[0]);
  });

  it("sets a lit answer's text in whichever of cream or ink stands out more", () => {
    // Gold is light enough that cream text on it would be faint; blue is dark enough for cream.
    expect(answerInk(2)).toBe(stageColors.ink);
    expect(answerInk(3)).toBe(stageColors.cream);
  });
});

describe("reading from the sofa", () => {
  // What a screen says: questions, answers, names, steps, rows.
  const PRIMARY = ["hero", "headline", "title", "label", "chip", "lead"] as const;
  // What goes with it: notes, captions, eyebrows, the wordmark.
  const SECONDARY = ["brand", "body", "caption", "eyebrow"] as const;

  it("sets every primary role at 36 pt or more", () => {
    for (const role of PRIMARY) {
      expect(stageType[role].fontSize).toBeGreaterThanOrEqual(TV_PRIMARY_MIN_SIZE);
    }
  });

  it("sets every secondary role at 28 pt or more", () => {
    for (const role of SECONDARY) {
      expect(stageType[role].fontSize).toBeGreaterThanOrEqual(TV_SECONDARY_MIN_SIZE);
    }
  });

  it("names every role as one or the other", () => {
    expect([...PRIMARY, ...SECONDARY].sort()).toEqual(Object.keys(stageType).sort());
  });
});
