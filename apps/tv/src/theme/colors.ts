import { playerColors, themes, toHex } from "@partyround/design-tokens";
import { Record } from "effect";

// A living room is dark; the TV always uses the dark theme so it never glares.
const TV_THEME = themes.dark;

export const tvColors = Record.map(TV_THEME, toHex);

export const seatColors: ReadonlyArray<string> = playerColors.map(toHex);

export function seatColor(seat: number): string {
  const index = seat % seatColors.length;
  return seatColors[index] ?? tvColors.accent;
}

type SeatedPlayer = { readonly playerId: string };

/** A player keeps the colour of the seat they took when they joined. */
export function playerColor(seats: ReadonlyArray<SeatedPlayer>, playerId: string): string {
  const seat = seats.findIndex((candidate) => candidate.playerId === playerId);
  return seatColor(Math.max(seat, 0));
}
