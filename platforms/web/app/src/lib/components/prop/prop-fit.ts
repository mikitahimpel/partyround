import { propSizes } from "./prop-sizes";

export type PropName = keyof typeof propSizes;

/**
 * How much of its slot's height a square prop fills. Other shapes are sized to the same area,
 * so a flat, wide prop reads as big as a round one: it fills less height and more width.
 */
const SQUARE_FILL = 0.9;

/** The share of the slot's height the prop takes: the same area whatever its proportions. */
export const propFill = (name: PropName): number => {
  const { width, height } = propSizes[name];
  const aspect = width / height;
  const fill = SQUARE_FILL / Math.sqrt(aspect);
  return Math.min(1, fill);
};

const PROPS_PATH = "/images/props";

export const propSources = (name: PropName) => {
  const { webp } = propSizes[name];
  const vector = !webp;
  return {
    src: `${PROPS_PATH}/${name}.${vector ? "svg" : "png"}`,
    webp: webp ? `${PROPS_PATH}/${name}.webp` : undefined,
  };
};
