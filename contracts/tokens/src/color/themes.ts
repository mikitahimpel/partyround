import type { Oklch } from "./oklch.ts";
import { palette, playerColors } from "./palette.ts";

export type ColorRole =
  | "background"
  | "surface"
  | "surface-raised"
  | "surface-overlay"
  | "surface-sunken"
  | "stage"
  | "fill"
  | "fill-hover"
  | "fill-active"
  | "control-thumb"
  | "foreground"
  | "foreground-muted"
  | "foreground-subtle"
  | "border"
  | "border-strong"
  | "primary"
  | "primary-hover"
  | "primary-foreground"
  | "accent"
  | "accent-hover"
  | "accent-foreground"
  | "accent-soft"
  | "accent-text"
  | "ring"
  | "danger"
  | "danger-soft"
  | "danger-text"
  | "success"
  | "success-soft"
  | "warning"
  | "warning-soft"
  | "scrim";

export type ThemeName = "dark" | "light";
export type ThemeColors = Readonly<Record<ColorRole, Oklch>>;

const { neutral, coral, red, green, amber, translucent } = palette;

const dark: ThemeColors = {
  background: neutral[950],
  surface: neutral[900],
  "surface-raised": neutral[850],
  "surface-overlay": neutral[800],
  "surface-sunken": neutral[975],
  // A well sunk into the card: equal to `surface`, the props' set would vanish into the card.
  stage: neutral[975],
  fill: translucent.white(0.06),
  "fill-hover": translucent.white(0.09),
  "fill-active": translucent.white(0.13),
  // The selected segment sits on a `fill` track, so it must be lighter than fill plus surface.
  "control-thumb": translucent.white(0.14),
  foreground: neutral[50],
  "foreground-muted": neutral[400],
  "foreground-subtle": neutral[500],
  border: translucent.white(0.08),
  "border-strong": translucent.white(0.15),
  primary: neutral[50],
  "primary-hover": neutral[200],
  "primary-foreground": neutral[925],
  accent: coral[500],
  "accent-hover": coral[400],
  "accent-foreground": neutral[975],
  "accent-soft": { ...coral[500], alpha: 0.16 },
  "accent-text": coral[400],
  ring: { ...coral[500], alpha: 0.7 },
  danger: red[400],
  "danger-soft": { ...red[400], alpha: 0.14 },
  "danger-text": red[400],
  success: green[400],
  "success-soft": { ...green[400], alpha: 0.14 },
  warning: amber[400],
  "warning-soft": { ...amber[400], alpha: 0.14 },
  scrim: translucent.black(0.56),
};

const light: ThemeColors = {
  background: neutral[100],
  surface: neutral[50],
  "surface-raised": palette.white,
  "surface-overlay": palette.white,
  "surface-sunken": neutral[150],
  // The props are rendered on a dark set, so their stage stays dark in the light theme too.
  stage: neutral[900],
  fill: translucent.black(0.04),
  "fill-hover": translucent.black(0.07),
  "fill-active": translucent.black(0.1),
  "control-thumb": palette.white,
  foreground: neutral[925],
  "foreground-muted": neutral[600],
  "foreground-subtle": neutral[500],
  border: translucent.black(0.09),
  "border-strong": translucent.black(0.16),
  primary: neutral[925],
  "primary-hover": neutral[750],
  "primary-foreground": neutral[50],
  accent: coral[600],
  "accent-hover": coral[500],
  "accent-foreground": neutral[975],
  "accent-soft": { ...coral[600], alpha: 0.12 },
  "accent-text": coral[700],
  ring: { ...coral[600], alpha: 0.6 },
  danger: red[600],
  "danger-soft": { ...red[600], alpha: 0.1 },
  "danger-text": red[600],
  success: green[600],
  "success-soft": { ...green[600], alpha: 0.12 },
  warning: amber[600],
  "warning-soft": { ...amber[400], alpha: 0.22 },
  scrim: translucent.black(0.32),
};

export const themes: Readonly<Record<ThemeName, ThemeColors>> = { dark, light };

export { playerColors };
