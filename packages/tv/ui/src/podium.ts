import { Array as Arr } from "effect";

import type { BoardRow } from "./board.ts";

/** A place on the podium, shared by every player tied on it. */
export interface PodiumPlace {
  readonly rank: number;
  readonly rows: ReadonlyArray<BoardRow>;
}

export const PODIUM_LAST_RANK = 3;

const pointsOf = (row: BoardRow) => row.points ?? 0;

// Competition ranking, as on the web podium: two players tied first are both 1, the next is 3.
const rankOf = (rows: ReadonlyArray<BoardRow>, row: BoardRow) =>
  1 + rows.filter((other) => pointsOf(other) > pointsOf(row)).length;

const joinPlace = (places: ReadonlyArray<PodiumPlace>, rank: number, row: BoardRow) => {
  const last = Arr.last(places);
  if (last._tag === "None" || last.value.rank !== rank) return [...places, { rank, rows: [row] }];
  return [...places.slice(0, -1), { rank, rows: [...last.value.rows, row] }];
};

/** Groups rows already sorted by points into ranked places. */
export const placesOf = (rows: ReadonlyArray<BoardRow>): ReadonlyArray<PodiumPlace> =>
  rows.reduce<ReadonlyArray<PodiumPlace>>(
    (places, row) => joinPlace(places, rankOf(rows, row), row),
    [],
  );

/** The places that stand on the podium: ranks 1 to 3, ties included. */
export const podiumPlaces = (rows: ReadonlyArray<BoardRow>): ReadonlyArray<PodiumPlace> =>
  placesOf(rows).filter((place) => place.rank <= PODIUM_LAST_RANK);
