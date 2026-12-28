import { describe, expect, it } from "vitest";
import { gameColors, toHex } from "@partyround/tokens";
import { brandLayerSvg, brandMarkSvg, gameMarkSvg, markNames, markSvg } from "./marks.ts";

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

  it("keeps the original logo: three circles of radius 9.7 placed as in the 64 box", () => {
    const svg = brandMarkSvg();
    for (const [cx, cy] of [
      [64, 64],
      [98.6, 64],
      [81.2, 95],
    ]) {
      expect(svg).toContain(`<circle cx="${cx}" cy="${cy}" r="19.4"`);
    }
    for (const color of ["#ff6a3d", "#23b7d2", "#f5d75c"]) {
      expect(svg).toContain(color);
    }
  });

  it("splits the logo into the Apple TV icon's layers", () => {
    expect(brandLayerSvg("tile")).not.toContain("<circle");
    expect(brandLayerSvg("back-domes").match(/<circle/g)).toHaveLength(2);
    expect(brandLayerSvg("front-dome").match(/<circle/g)).toHaveLength(1);
  });
});
