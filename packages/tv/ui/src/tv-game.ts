import type { DisplayGameModel, Seats } from "@partyround/display-model";
import type { ReactNode } from "react";

export interface TvStageProps<View> {
  readonly view: View;
  readonly seats: Seats;
  readonly now: number;
  /** When the room's round timer runs out, if one is running. */
  readonly timerEndsAt: number | null;
}

/** What a game ships for the TV: its display model and the stage it draws under the header. */
export interface TvGame<View> extends DisplayGameModel<View> {
  readonly Stage: (props: TvStageProps<View>) => ReactNode;
}

export const defineTvGame = <View>(game: TvGame<View>): TvGame<View> => game;
