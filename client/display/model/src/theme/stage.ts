import { nativeTokens } from "@partyround/tokens";

import { tvColors } from "./colors.ts";

/**
 * The TV's stage palette, from `stage` in `@partyround/tokens`, which the web app stands on
 * too: a warm near-black ground, warm cards, and cream "game piece" faces with teal ink that
 * echo the 3D props. Flat colours only.
 */
export const stageColors = {
  ...nativeTokens.stage,
  coral: tvColors.accent,
  warning: tvColors.warning,
  danger: tvColors.danger,
} as const;

/** A result's note: green for a right answer, red for a wrong one. */
export const resultNoteColor = (tone: "right" | "wrong" | undefined): string =>
  tone === "wrong" ? stageColors.danger : stageColors.live;

/** Answer faces take the props' own enamel colours, in the order the keys are read out. */
export const answerColors: ReadonlyArray<string> = nativeTokens.answerColors;

export const answerColor = (position: number): string =>
  answerColors[position % answerColors.length] ?? stageColors.coral;

const SRGB_LINEAR_KNEE = 0.04045;

const channelLuminance = (value: number): number =>
  value <= SRGB_LINEAR_KNEE ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

/** WCAG relative luminance of a `#rrggbb` colour. */
const luminance = (hex: string): number => {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    channelLuminance(Number.parseInt(hex.slice(start, start + 2), 16) / 255),
  );
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
};

const contrast = (one: string, other: string): number => {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light! + 0.05) / (dark! + 0.05);
};

/**
 * Text on an answer lit in its own colour (the right answer at a reveal): cream or the dark
 * ink, whichever stands out more from that colour, so the gold answer reads as well as the blue.
 */
export const answerInk = (position: number): string => {
  const fill = answerColor(position);
  const cream = contrast(fill, stageColors.cream);
  const ink = contrast(fill, stageColors.ink);
  return cream >= ink ? stageColors.cream : stageColors.ink;
};
