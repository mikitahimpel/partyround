import type { Place as RankedPlace, Ranked } from "@partyround/game-core";

/** One player's final result as the finished screens show it, before ranking. */
export interface Standing {
  readonly id: string;
  readonly name: string;
  /** Orders the players; equal scores share a place. */
  readonly score: number;
  /** Replaces "N pts" for games that do not score in points. */
  readonly scoreText?: string;
  readonly isYou?: boolean;
}

export type RankedStanding = Ranked<Standing>;

export type Place = RankedPlace<Standing>;
