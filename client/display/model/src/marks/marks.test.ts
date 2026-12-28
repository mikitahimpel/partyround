import { describe, expect, it } from "vitest";
import { gameColors, toHex } from "@partyround/tokens";
import { brandMarkSvg, gameMarkSvg, markNames, markSvg } from "./marks.ts";

describe("marks", () => {
  it.each(markNames)("draws %s as one square SVG", (name) => {
    const svg = markSvg(name);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">')).toBe(
      true,
    );
    expect(svg.match(/<svg/g)).toHaveLength(1);
  });

  it("paints each game token in its own body and partner colours", () => {
    for (const game of ["who-am-i", "quiz", "signal"] as const) {
      const svg = gameMarkSvg(game);
      expect(svg).toContain(toHex(gameColors[game].base));
      expect(svg).toContain(toHex(gameColors[game].partner));
    }
  });

  it("gathers one marble per game into the logo", () => {
    const svg = brandMarkSvg();
    for (const colors of Object.values(gameColors)) {
      expect(svg).toContain(toHex(colors.base));
    }
  });
});
