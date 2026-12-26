import { type TypeRole, type TypeStyle, typeScale } from "@partyround/design-tokens";
import { Record } from "effect";

export type TvTypeStyle = {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly fontWeight: TvFontWeight;
  readonly letterSpacing: number;
};

type TvFontWeight = "400" | "500" | "600" | "700" | "800";

// Web sizes are read at arm's length; at 3 m the same angular size needs about twice the points.
export const TV_TYPE_SCALE = 2;
// tvOS HIG: nothing on a TV is legible below 23 pt.
export const TV_MIN_FONT_SIZE = 23;
// The hero join code and timer are read from across the room, above the scale's largest role.
export const TV_HERO_FONT_SIZE = 160;

const WEIGHT_STEP = 100;

function nearestWeight(weight: number): TvFontWeight {
  const rounded = Math.round(weight / WEIGHT_STEP) * WEIGHT_STEP;
  return String(rounded) as TvFontWeight;
}

export function tvTypeStyle(style: TypeStyle): TvTypeStyle {
  const fontSize = Math.max(style.sizePx * TV_TYPE_SCALE, TV_MIN_FONT_SIZE);
  const lineHeight = Math.max(style.lineHeightPx * TV_TYPE_SCALE, fontSize);
  return {
    fontSize,
    lineHeight,
    fontWeight: nearestWeight(style.weight),
    letterSpacing: Number((style.trackingEm * fontSize).toFixed(2)),
  };
}

export const tvTypeScale = Record.map(typeScale, tvTypeStyle);

export type { TypeRole };
