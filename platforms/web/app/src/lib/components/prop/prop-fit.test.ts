import { describe, expect, it } from "vitest";
import { propFill, propSources, type PropName } from "./prop-fit";
import { propSizes } from "./prop-sizes";

const drawnArea = (name: PropName) => {
  const { width, height } = propSizes[name];
  const fill = propFill(name);
  return fill * fill * (width / height);
};

describe("propFill", () => {
  it("draws a wide prop and a round one to the same area", () => {
    expect(drawnArea("game-props-collage")).toBeCloseTo(drawnArea("timer-puck"), 5);
  });

  it("gives a wide prop less of the slot's height", () => {
    expect(propFill("game-props-collage")).toBeLessThan(propFill("mystery-role-token"));
  });

  it("never draws a prop taller than its slot", () => {
    for (const name of Object.keys(propSizes) as Array<PropName>) {
      expect(propFill(name)).toBeLessThanOrEqual(1);
    }
  });
});

describe("propSources", () => {
  it("offers a WebP beside a raster prop", () => {
    expect(propSources("timer-puck")).toEqual({
      src: "/images/props/timer-puck.png",
      webp: "/images/props/timer-puck.webp",
    });
  });

  it("serves a vector prop alone", () => {
    expect(propSources("board-grid")).toEqual({
      src: "/images/props/board-grid.svg",
      webp: undefined,
    });
  });
});
