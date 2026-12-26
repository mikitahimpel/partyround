import type { RankedRow } from "@partyround/display-model";

// Five 96 pt pills a side fill the column beside the podium prop.
export const STANDINGS_PER_SIDE = 5;

export interface StandingsSplit {
  readonly winners: ReadonlyArray<RankedRow>;
  readonly others: ReadonlyArray<RankedRow>;
}

/** Winners stand left of the podium prop, everyone else right of it, in rank order. */
export const splitStandings = (ranked: ReadonlyArray<RankedRow>): StandingsSplit => ({
  winners: ranked.filter((row) => row.rank === 1).slice(0, STANDINGS_PER_SIDE),
  others: ranked.filter((row) => row.rank !== 1).slice(0, STANDINGS_PER_SIDE),
});
