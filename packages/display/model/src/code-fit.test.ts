import { describe, expect, it } from "@effect/vitest";

import { fitCodeSize, heroFaceWidth, LOBBY_CODE_WIDTH } from "./code-fit.ts";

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
