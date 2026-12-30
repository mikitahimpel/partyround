import { fromHex, type Oklch } from "./oklch.ts";

/**
 * The stage: the TV's palette, which the web app stands on too. A warm near-black ground, warm
 * cards floating on it, and cream "faces" with teal ink, the tiles of the 3D props, for whatever
 * a player reads or presses first. First drawn in hex for the 1920×1080 mockups, so the values
 * stay in hex and convert exactly both ways.
 */
const stageHex = {
  ground: "#0f0d0b",
  card: "#171411",
  // A card lifted one step: a seat or a row on a card.
  cardRaised: "#1f1b17",
  cardSunken: "#120f0d",
  // The well of a text field, darker than any card so it reads as cut in.
  well: "#0b0908",
  // Only the TV's cards still outline themselves with it, until they move to elevation.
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
  live: "#5fc98a",
} as const;

export type StageColorName = keyof typeof stageHex;

export const stage: Readonly<Record<StageColorName, Oklch>> = Object.fromEntries(
  Object.entries(stageHex).map(([name, hex]) => [name, fromHex(hex)]),
) as Record<StageColorName, Oklch>;

/** Answer keys A–D take the props' own enamel colours, in the order the keys are read out. */
export const answerColors: ReadonlyArray<Oklch> = ["#2f8f8f", "#e2643f", "#c9962e", "#3c6f9e"].map(
  fromHex,
);
