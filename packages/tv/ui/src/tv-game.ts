import type { ReactNode } from "react";

import type { Board } from "./board.ts";
import type { Seats } from "./seats.ts";

export interface TvStageProps<View> {
  readonly view: View;
  readonly seats: Seats;
  readonly now: number;
  /** When the room's round timer runs out, if one is running. */
  readonly timerEndsAt: number | null;
}

/** One demo moment, built from the time it goes on screen so its timers count down live. */
export type TvDemoBeat<View> = (startedAt: number) => View;

/** The part of a game's TV view that is plain data and functions, testable without a screen. */
export interface TvGameModel<View> {
  readonly title: string;
  /** What the stage is about, after the game's name in the eyebrow: "Question 3 of 10". */
  readonly eyebrow: (view: View) => string;
  readonly board: (view: View, seats: Seats) => Board;
  readonly demo: ReadonlyArray<TvDemoBeat<View>>;
}

/**
 * What a game ships for the TV: the stage it draws under the room's header, the board for
 * the final standings, and a few beats for the demo mode.
 */
export interface TvGame<View> extends TvGameModel<View> {
  readonly Stage: (props: TvStageProps<View>) => ReactNode;
}

export const defineTvGameModel = <View>(model: TvGameModel<View>): TvGameModel<View> => model;

export const defineTvGame = <View>(game: TvGame<View>): TvGame<View> => game;
