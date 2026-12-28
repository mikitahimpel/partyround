/** Anything that can be ranked: a higher score ranks first, equal scores share a place. */
export interface Scored {
  readonly score: number;
}

export type Ranked<T extends Scored> = T & { readonly rank: number };

/** A place on the podium, shared by every player tied on it. */
export interface Place<T extends Scored> {
  readonly rank: number;
  readonly standings: ReadonlyArray<Ranked<T>>;
}

export interface PodiumSplit<T extends Scored> {
  readonly podium: ReadonlyArray<Place<T>>;
  readonly rest: ReadonlyArray<Ranked<T>>;
}

export const PODIUM_LAST_RANK = 3;

const byScoreDescending = (left: Scored, right: Scored) => right.score - left.score;

const byRank = (left: { readonly rank: number }, right: { readonly rank: number }) =>
  left.rank - right.rank;

// Competition ranking: two players tied first are both 1, and the next player is 3.
const rankOf = (standings: ReadonlyArray<Scored>, standing: Scored) =>
  1 + standings.filter((other) => other.score > standing.score).length;

/** Sorts by score, highest first, keeping the given order among equal scores. */
export const rankByScore = <T extends Scored>(
  standings: ReadonlyArray<T>,
): ReadonlyArray<Ranked<T>> =>
  [...standings]
    .sort(byScoreDescending)
    .map((standing) => ({ ...standing, rank: rankOf(standings, standing) }));

const appendTo = <T extends Scored>(
  places: ReadonlyArray<Place<T>>,
  standing: Ranked<T>,
): ReadonlyArray<Place<T>> => {
  const last = places.at(-1);
  if (last?.rank !== standing.rank) {
    return [...places, { rank: standing.rank, standings: [standing] }];
  }
  const shared = { rank: last.rank, standings: [...last.standings, standing] };
  return [...places.slice(0, -1), shared];
};

export const placesOf = <T extends Scored>(
  ranked: ReadonlyArray<Ranked<T>>,
): ReadonlyArray<Place<T>> =>
  [...ranked].sort(byRank).reduce<ReadonlyArray<Place<T>>>(appendTo, []);

/** The places from first to third stand on the podium; everyone below is listed. */
export const splitPodium = <T extends Scored>(ranked: ReadonlyArray<Ranked<T>>): PodiumSplit<T> => {
  const places = placesOf(ranked);
  return {
    podium: places.filter((place) => place.rank <= PODIUM_LAST_RANK),
    rest: places
      .filter((place) => place.rank > PODIUM_LAST_RANK)
      .flatMap((place) => place.standings),
  };
};
