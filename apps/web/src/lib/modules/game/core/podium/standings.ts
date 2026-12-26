/** One player's final result, before ranking. */
export interface Standing {
  readonly id: string;
  readonly name: string;
  /** Orders the players; equal scores share a place. */
  readonly score: number;
  /** Replaces "N pts" for games that do not score in points. */
  readonly scoreText?: string;
  readonly isYou?: boolean;
}

export interface RankedStanding extends Standing {
  readonly rank: number;
}

/** A place on the podium, shared by every player tied on it. */
export interface Place {
  readonly rank: number;
  readonly standings: ReadonlyArray<RankedStanding>;
}

export interface PodiumSplit {
  readonly podium: ReadonlyArray<Place>;
  readonly rest: ReadonlyArray<RankedStanding>;
}

export const PODIUM_LAST_RANK = 3;

const byScoreDescending = (left: Standing, right: Standing) => right.score - left.score;

const byRank = (left: RankedStanding, right: RankedStanding) => left.rank - right.rank;

// Competition ranking: two players tied first are both 1, and the next player is 3.
const rankOf = (standings: ReadonlyArray<Standing>, standing: Standing) =>
  1 + standings.filter((other) => other.score > standing.score).length;

export const rankByScore = (standings: ReadonlyArray<Standing>): ReadonlyArray<RankedStanding> =>
  [...standings]
    .sort(byScoreDescending)
    .map((standing) => ({ ...standing, rank: rankOf(standings, standing) }));

const appendTo = (places: ReadonlyArray<Place>, standing: RankedStanding) => {
  const last = places.at(-1);
  if (last?.rank !== standing.rank)
    return [...places, { rank: standing.rank, standings: [standing] }];
  const shared = { rank: last.rank, standings: [...last.standings, standing] };
  return [...places.slice(0, -1), shared];
};

export const placesOf = (ranked: ReadonlyArray<RankedStanding>): ReadonlyArray<Place> =>
  [...ranked].sort(byRank).reduce<ReadonlyArray<Place>>(appendTo, []);

export const splitPodium = (ranked: ReadonlyArray<RankedStanding>): PodiumSplit => {
  const places = placesOf(ranked);
  return {
    podium: places.filter((place) => place.rank <= PODIUM_LAST_RANK),
    rest: places
      .filter((place) => place.rank > PODIUM_LAST_RANK)
      .flatMap((place) => place.standings),
  };
};
