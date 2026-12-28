import { CLUES_PER_ROUND } from "@partyround/game-signal";

export type CluePicks = ReadonlyArray<number>;
export type FullPicks = readonly [number, number, number];

const isFull = (picks: CluePicks): picks is FullPicks => picks.length === CLUES_PER_ROUND;

export const togglePick = (picks: CluePicks, gridIndex: number): CluePicks => {
  if (picks.includes(gridIndex)) return picks.filter((pick) => pick !== gridIndex);
  if (isFull(picks)) return picks;
  return [...picks, gridIndex];
};

export const fullPicks = (picks: CluePicks): FullPicks | null => (isFull(picks) ? picks : null);

export const pickOrder = (picks: CluePicks, gridIndex: number) => {
  const position = picks.indexOf(gridIndex);
  return position === -1 ? null : position + 1;
};
