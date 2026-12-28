import { describe, expect, it } from "@effect/vitest";

import {
  codeWidth,
  faceSizeIn,
  faceTextBox,
  fitCodeOnFace,
  fitCodeSize,
  heroFaceWidth,
  LOBBY_CODE_WIDTH,
} from "./code-fit.ts";

describe("fitCodeSize", () => {
  it("keeps the design's size for a short code", () => {
    expect(fitCodeSize({ code: "ABCD", width: LOBBY_CODE_WIDTH, size: 168, tracking: 6 })).toBe(
      168,
    );
  });

  it("shrinks a six-letter room code until it fits", () => {
    const size = fitCodeSize({ code: "96L24K", width: LOBBY_CODE_WIDTH, size: 168, tracking: 6 });
    expect(size).toBeLessThan(168);
    expect(6 * (size * 0.62 + 6)).toBeLessThanOrEqual(LOBBY_CODE_WIDTH);
  });

  it("measures the pairing tile's face", () => {
    expect(heroFaceWidth("invite-code-tile")).toBeGreaterThan(400);
    expect(heroFaceWidth("game-room-hero")).toBe(0);
  });
});

const TRACKING = 8;
const DESIGN_SIZE = 170;
// The pairing screen's box, the old showcase card's, and a small one.
const BOXES = [
  { width: 850, height: 620 },
  { width: 720, height: 680 },
  { width: 400, height: 300 },
];
// The widest glyphs, from four letters to eight; live pairing codes have six.
const CODES = ["WMWM", "K7Q2", "WMWMW", "WMWMWM", "VURZEW", "WMWMWMW", "WMWMWMWM"];

const faceOf = (box: { width: number; height: number }) => {
  const face = faceSizeIn("invite-code-tile", box);
  if (face === null) {
    throw new Error("the pairing tile has a face");
  }
  return face;
};

describe("fitCodeOnFace", () => {
  it("keeps every code inside the face with even room around it", () => {
    for (const box of BOXES) {
      const face = faceOf(box);
      const inner = faceTextBox(face);
      for (const code of CODES) {
        const size = fitCodeOnFace({ code, face, size: DESIGN_SIZE, tracking: TRACKING });
        expect(codeWidth(code, size, TRACKING)).toBeLessThanOrEqual(inner.width);
        expect(size).toBeLessThanOrEqual(inner.height);
      }
    }
  });

  it("leaves a tenth of the face free at each side and a fifth above and below", () => {
    const face = { width: 500, height: 300 };
    expect(faceTextBox(face)).toEqual({ width: 400, height: 180 });
  });

  it("shrinks only as a code gets longer, never past the design's size", () => {
    const face = faceOf(BOXES[0]!);
    const sizes = ["WMWM", "WMWMW", "WMWMWM", "WMWMWMW", "WMWMWMWM"].map((code) =>
      fitCodeOnFace({ code, face, size: DESIGN_SIZE, tracking: TRACKING }),
    );
    expect(sizes.every((size) => size <= DESIGN_SIZE)).toBe(true);
    expect([...sizes].sort((a, b) => b - a)).toEqual(sizes);
  });

  it("has no face to fit on a prop without one", () => {
    expect(faceSizeIn("game-room-hero", BOXES[0]!)).toBeNull();
  });
});
