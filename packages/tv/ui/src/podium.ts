import { type Place, type Ranked, rankByScore, splitPodium } from "@partyround/game-core";

import type { BoardRow } from "./board.ts";

export type ScoredRow = BoardRow & { readonly score: number };

export type PodiumPlace = Place<ScoredRow>;

export type RankedRow = Ranked<ScoredRow>;

const scoredRow = (row: BoardRow): ScoredRow => ({ ...row, score: row.points ?? 0 });

/** The board's top places, ranked the same way as on the web podium. */
export const podiumPlaces = (rows: ReadonlyArray<BoardRow>): ReadonlyArray<PodiumPlace> =>
  splitPodium(rankByScore(rows.map(scoredRow))).podium;

/** Every row with its competition rank: two players tied first are both 1, the next is 3. */
export const rankedRows = (rows: ReadonlyArray<BoardRow>): ReadonlyArray<RankedRow> =>
  rankByScore(rows.map(scoredRow));

const FIRST_PLACE = 1;

export const winnersOf = (ranked: ReadonlyArray<RankedRow>): ReadonlyArray<RankedRow> =>
  ranked.filter((row) => row.rank === FIRST_PLACE);

/** "Ana", "Ana & Chloé", "Ana, Ben & Chloé". */
export const joinNames = (names: ReadonlyArray<string>): string => {
  const last = names.at(-1);
  if (last === undefined) {
    return "";
  }
  const rest = names.slice(0, -1);
  return rest.length === 0 ? last : `${rest.join(", ")} & ${last}`;
};

/** The final headline names everyone tied for first. */
export const winnerHeadline = (ranked: ReadonlyArray<RankedRow>): string => {
  const names = winnersOf(ranked).map((row) => row.name);
  if (names.length === 0) {
    return "Final standings";
  }
  const verb = names.length === 1 ? "wins" : "win";
  return `${joinNames(names)} ${verb}`;
};

export const pointsLabel = (points: number): string =>
  points === 1 ? "1 point" : `${points} points`;

export const winnerDetail = (ranked: ReadonlyArray<RankedRow>): string => {
  const winners = winnersOf(ranked);
  const points = pointsLabel(winners[0]?.score ?? 0);
  return winners.length > 1 ? `Tied at ${points}` : `With ${points}`;
};
