import type { Board } from "./board.ts";
import type { Seats } from "./seats.ts";

/** One demo moment, built from the time it goes on screen so its timers count down live. */
export type DisplayDemoBeat<View> = (startedAt: number) => View;

/**
 * What a game tells every big screen about its view, as plain data and functions: its name,
 * the header's eyebrow, the board for the final standings and a few beats for the demo.
 */
export interface DisplayGameModel<View> {
  readonly title: string;
  /** What the stage is about, after the game's name in the eyebrow: "Question 3 of 10". */
  readonly eyebrow: (view: View) => string;
  readonly board: (view: View, seats: Seats) => Board;
  readonly demo: ReadonlyArray<DisplayDemoBeat<View>>;
}

export const defineDisplayGameModel = <View>(
  model: DisplayGameModel<View>,
): DisplayGameModel<View> => model;
