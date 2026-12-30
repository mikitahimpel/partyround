import { oklch, type Oklch } from "./oklch.ts";
import { CORAL_HUE } from "./palette.ts";

/**
 * Each game owns a pair: a body colour for its enamel token and a partner colour for the glyph
 * raised on it. The tones of one colour are the light falling on it from the top left, like the
 * 3D props: `light` where the light lands, `base` the colour itself, `shade` turning away,
 * `deep` the side in shadow.
 */
export interface GameColors {
  readonly light: Oklch;
  readonly base: Oklch;
  readonly shade: Oklch;
  readonly deep: Oklch;
  readonly partnerLight: Oklch;
  readonly partner: Oklch;
  readonly partnerShade: Oklch;
}

/** The ids of `@partyround/schema`'s GameModeId; tokens depend on no other package. */
export type GameColorKey = "who-am-i" | "quiz" | "signal" | "board";

// How far each tone steps from the base, in OKLCH lightness and as a share of its chroma.
const LIGHT_STEP = 0.11;
const LIGHT_CHROMA = 0.85;
const SHADE_STEP = -0.1;
const SHADE_CHROMA = 0.95;
const DEEP_STEP = -0.24;
const DEEP_CHROMA = 0.75;
const PARTNER_LIGHT_STEP = 0.09;
const PARTNER_LIGHT_CHROMA = 0.8;
const PARTNER_SHADE_STEP = -0.1;

// The props' own paint: a muted teal, a terracotta, an ochre gold and the cream of their tiles.
const TEAL_HUE = 193;
const OCHRE_HUE = 76;
const CREAM_HUE = 85;

const tone = (color: Oklch, step: number, chroma: number): Oklch =>
  oklch(color.l + step, color.c * chroma, color.h);

function gameColors(base: Oklch, partner: Oklch): GameColors {
  return {
    light: tone(base, LIGHT_STEP, LIGHT_CHROMA),
    base,
    shade: tone(base, SHADE_STEP, SHADE_CHROMA),
    deep: tone(base, DEEP_STEP, DEEP_CHROMA),
    partnerLight: tone(partner, PARTNER_LIGHT_STEP, PARTNER_LIGHT_CHROMA),
    partner,
    partnerShade: tone(partner, PARTNER_SHADE_STEP, 1),
  };
}

/**
 * The three colours the 3D props are painted in (teal, terracotta, ochre gold), so a game's
 * token sits next to its illustration as one set. They are still far enough apart to tell the
 * games apart on a TV across the room. Quiz takes the coral accent's hue: the brand colour is
 * one of the games.
 */
export const games: Readonly<Record<GameColorKey, GameColors>> = {
  "who-am-i": gameColors(oklch(0.6, 0.085, TEAL_HUE), oklch(0.93, 0.045, CREAM_HUE)),
  quiz: gameColors(oklch(0.63, 0.15, CORAL_HUE), oklch(0.93, 0.045, CREAM_HUE)),
  signal: gameColors(oklch(0.7, 0.12, OCHRE_HUE), oklch(0.5, 0.075, TEAL_HUE)),
  board: gameColors(oklch(0.7, 0.12, OCHRE_HUE), oklch(0.5, 0.075, TEAL_HUE)),
};

/** The metal and the base every game token and the logo share, taken from the props. */
export const enamel = {
  goldLight: oklch(0.9, 0.1, 88),
  gold: oklch(0.74, 0.13, 80),
  goldDeep: oklch(0.47, 0.09, 70),
  base: oklch(0.24, 0.015, 250),
} as const;
