import { tvColors } from "./colors.ts";

/**
 * The TV's stage palette, from the approved 1920×1080 mockups: a warm near-black ground, warm
 * cards, and cream "game piece" faces with teal ink that echo the 3D props. Flat colours only.
 */
export const stageColors = {
  ground: "#0f0d0b",
  card: "#171411",
  cardSunken: "#120f0d",
  cardBorder: "#2a2622",
  pillDark: "#1d1915",
  openSeat: "#211e1a",
  text: "#f6f2ea",
  textMuted: "#a39d94",
  textFaint: "#6f6961",
  cream: "#f3ecdf",
  ink: "#1d2a2a",
  inkMuted: "#5d6764",
  gold: "#c9962e",
  coral: tvColors.accent,
  live: "#5fc98a",
  warning: tvColors.warning,
  danger: tvColors.danger,
} as const;

/** A result's note: green for a right answer, red for a wrong one. */
export const resultNoteColor = (tone: "right" | "wrong" | undefined): string =>
  tone === "wrong" ? stageColors.danger : stageColors.live;

/** Answer faces take the props' own enamel colours, in the order the keys are read out. */
export const answerColors: ReadonlyArray<string> = ["#2f8f8f", "#e2643f", "#c9962e", "#3c6f9e"];

export const answerColor = (position: number): string =>
  answerColors[position % answerColors.length] ?? stageColors.coral;
