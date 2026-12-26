import type { ReactNode } from "react";

import type { Board } from "./board.ts";
import type { Seats } from "./seats.ts";

export interface TvStageProps<View> {
  readonly view: View;
  readonly seats: Seats;
  readonly now: number;
}

/** One demo moment, built from the time it goes on screen so its timers count down live. */
export type TvDemoBeat<View> = (startedAt: number) => View;

/** The part of a game's TV view that is plain data and functions, testable without a screen. */
export interface TvGameModel<View> {
  readonly title: string;
  readonly board: (view: View, seats: Seats) => Board;
  readonly demo: ReadonlyArray<TvDemoBeat<View>>;
}

/**
 * What a game ships for the TV: the stage it draws in the middle of the screen, the board for
 * the side rail and the podium, and a few beats for the demo mode.
 */
export interface TvGame<View> extends TvGameModel<View> {
  readonly Stage: (props: TvStageProps<View>) => ReactNode;
}

export const defineTvGameModel = <View>(model: TvGameModel<View>): TvGameModel<View> => model;

export const defineTvGame = <View>(game: TvGame<View>): TvGame<View> => game;
