import { type Place, rankByScore, splitPodium } from "@partyround/game-core";

import type { BoardRow } from "./board.ts";

export type ScoredRow = BoardRow & { readonly score: number };

export type PodiumPlace = Place<ScoredRow>;

const scoredRow = (row: BoardRow): ScoredRow => ({ ...row, score: row.points ?? 0 });

/** The board's top places, ranked the same way as on the web podium. */
export const podiumPlaces = (rows: ReadonlyArray<BoardRow>): ReadonlyArray<PodiumPlace> =>
  splitPodium(rankByScore(rows.map(scoredRow))).podium;
