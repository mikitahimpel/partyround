import { oklch, type Oklch } from "./color/oklch.ts";
import type { ThemeName } from "./color/themes.ts";

/**
 * Depth without lines: every raised thing is light along its top edge and a soft shadow below.
 * No border, divider or coloured bottom edge marks a surface; a pressed one comes closer to the
 * table, so its shadow tightens.
 */
export type ShadowLayer = {
  readonly x: number;
  readonly y: number;
  readonly blur: number;
  readonly spread: number;
  readonly color: Oklch;
};

export type Material = {
  /** The 1px of light along the top edge, drawn inside the shape. */
  readonly edgeLight: Oklch;
  /** Shadows below, the tight contact shadow first. */
  readonly shadows: ReadonlyArray<ShadowLayer>;
};

/** `surface`: a card. `raised`: the one hero card of a page. `face`: a cream piece or a primary
 *  capsule. `pressed`: a face held down. */
export type MaterialName = "surface" | "raised" | "face" | "pressed";

const layer = (x: number, y: number, blur: number, spread: number, color: Oklch): ShadowLayer => ({
  x,
  y,
  blur,
  spread,
  color,
});

const black = (alpha: number) => oklch(0, 0, 0, alpha);
// Light shadows keep the warm neutral hue so they don't read grey-blue on paper.
const warm = (alpha: number) => oklch(0.2, 0.01, 75, alpha);
const warmLight = (alpha: number) => oklch(1, 0.02, 80, alpha);
const white = (alpha: number) => oklch(1, 0, 0, alpha);

const dark: Readonly<Record<MaterialName, Material>> = {
  surface: {
    edgeLight: warmLight(0.06),
    shadows: [layer(0, 1, 2, 0, black(0.4)), layer(0, 8, 24, -6, black(0.5))],
  },
  raised: {
    edgeLight: warmLight(0.08),
    shadows: [layer(0, 2, 4, 0, black(0.4)), layer(0, 24, 48, -12, black(0.65))],
  },
  face: {
    edgeLight: white(0.65),
    shadows: [layer(0, 1, 2, 0, black(0.35)), layer(0, 12, 28, -10, black(0.6))],
  },
  pressed: {
    edgeLight: white(0.45),
    shadows: [layer(0, 1, 1, 0, black(0.4)), layer(0, 4, 10, -6, black(0.55))],
  },
};

const light: Readonly<Record<MaterialName, Material>> = {
  surface: {
    edgeLight: white(0.7),
    shadows: [layer(0, 1, 2, 0, warm(0.06)), layer(0, 8, 24, -6, warm(0.1))],
  },
  raised: {
    edgeLight: white(0.8),
    shadows: [layer(0, 2, 4, 0, warm(0.06)), layer(0, 24, 48, -12, warm(0.16))],
  },
  face: {
    edgeLight: white(0.9),
    shadows: [layer(0, 1, 2, 0, warm(0.1)), layer(0, 12, 28, -10, warm(0.22))],
  },
  pressed: {
    edgeLight: white(0.7),
    shadows: [layer(0, 1, 1, 0, warm(0.12)), layer(0, 4, 10, -6, warm(0.18))],
  },
};

export const materials: Readonly<Record<ThemeName, Readonly<Record<MaterialName, Material>>>> = {
  dark,
  light,
};

/**
 * A field is a well cut into its card: a soft shadow inside its top edge. On paper it stays
 * faint, or the well reads as an outline.
 */
export const wells: Readonly<Record<ThemeName, ShadowLayer>> = {
  dark: layer(0, 1, 2, 0, black(0.5)),
  light: layer(0, 1, 2, 0, warm(0.08)),
};

/** Corner radii by role, in px. Rows sit 8px inside a surface, so 28 − 8 keeps them concentric. */
export const shapes = {
  surface: 28,
  hero: 36,
  row: 20,
  tile: 22,
  field: 16,
  capsule: 9999,
} as const;

export type ShapeName = keyof typeof shapes;

/**
 * A press is felt at once: the shape shrinks a little and its shadow tightens on pointer-down,
 * then springs back (the snappy spring) on release. A row on a card moves less than a control.
 */
export const press = {
  scale: 0.97,
  rowScale: 0.985,
  durationMs: 100,
} as const;

/**
 * Keyboard focus is one ring for every control: an outline, so it follows the control's own
 * radius, drawn a little outside its edge. A control packed into a track or a card row draws
 * it inside instead (a negative offset), and a field inside a palette or sheet draws none.
 */
export const focusRing = {
  widthPx: 2,
  offsetPx: 2,
} as const;
