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
