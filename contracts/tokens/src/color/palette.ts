import { oklch, withAlpha } from "./oklch.ts";

// A faint warm hue keeps greys from reading blue-cold next to the coral accent.
const NEUTRAL_HUE = 75;
const NEUTRAL_CHROMA = 0.004;
export const CORAL_HUE = 37;

function neutral(lightness: number) {
  return oklch(lightness, NEUTRAL_CHROMA, NEUTRAL_HUE);
}

const white = oklch(1, 0, 0);
const black = oklch(0, 0, 0);

export const palette = {
  white,
  black,
  neutral: {
    50: neutral(0.985),
    100: neutral(0.968),
    150: neutral(0.945),
    200: neutral(0.91),
    300: neutral(0.84),
    400: neutral(0.72),
    500: neutral(0.58),
    600: neutral(0.46),
    700: neutral(0.32),
    750: neutral(0.255),
    800: neutral(0.235),
    850: neutral(0.215),
    900: neutral(0.19),
    925: neutral(0.172),
    950: neutral(0.155),
    975: neutral(0.135),
  },
  coral: {
    400: oklch(0.76, 0.15, 40),
    500: oklch(0.71, 0.18, CORAL_HUE),
    600: oklch(0.64, 0.19, CORAL_HUE),
    700: oklch(0.56, 0.18, CORAL_HUE),
  },
  red: { 400: oklch(0.7, 0.17, 25), 600: oklch(0.58, 0.2, 27) },
  green: { 400: oklch(0.76, 0.14, 152), 600: oklch(0.56, 0.13, 152) },
  amber: { 400: oklch(0.84, 0.14, 85), 600: oklch(0.64, 0.13, 70) },
  translucent: {
    white: (alpha: number) => withAlpha(white, alpha),
    black: (alpha: number) => withAlpha(black, alpha),
  },
} as const;

// Seat colours for players: equal lightness so no seat looks more important than another.
export const playerColors = [
  oklch(0.72, 0.16, CORAL_HUE),
  oklch(0.86, 0.14, 95),
  oklch(0.75, 0.14, 152),
  oklch(0.74, 0.12, 215),
  oklch(0.7, 0.13, 255),
  oklch(0.74, 0.14, 355),
  oklch(0.8, 0.11, 178),
  oklch(0.78, 0.1, 65),
] as const;
