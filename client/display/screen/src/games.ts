import type { ImageRef } from "@partyround/schema";
import type { Scene, StageScreen } from "@partyround/game-sdk/screen";
import { quizBigScreen } from "@partyround/game-quiz";
import { signalBigScreen } from "@partyround/game-signal";
import { whoAmIBigScreen } from "@partyround/game-who-am-i";
import { standingsBoard, type Board, type Seats } from "@partyround/display-model";

import { GameStage } from "./tv-screen.ts";

/** Each game ships its own big screen; a new game adds one case to each match below. */
export const gameTitleOf = GameStage.$match({
  WhoAmI: () => whoAmIBigScreen.title,
  Quiz: () => quizBigScreen.title,
  Signal: () => signalBigScreen.title,
});

export const gameEyebrowOf = GameStage.$match({
  WhoAmI: ({ view }) => whoAmIBigScreen.eyebrow(view),
  Quiz: ({ view }) => quizBigScreen.eyebrow(view),
  Signal: ({ view }) => signalBigScreen.eyebrow(view),
});

export const boardOf = (stage: GameStage, seats: Seats): Board =>
  standingsBoard(
    GameStage.$match(stage, {
      WhoAmI: ({ view }) => whoAmIBigScreen.standings(view, seats),
      Quiz: ({ view }) => quizBigScreen.standings(view, seats),
      Signal: ({ view }) => signalBigScreen.standings(view, seats),
    }),
    seats,
  );

/** What the platforms draw for a game: its moment as screen primitives. */
export const stageScreenOf = (stage: GameStage, scene: Scene): StageScreen =>
  GameStage.$match(stage, {
    WhoAmI: ({ view }) => whoAmIBigScreen.screen(view, scene),
    Quiz: ({ view }) => quizBigScreen.screen(view, scene),
    Signal: ({ view }) => signalBigScreen.screen(view, scene),
  });

export const picturesAheadOf = GameStage.$match({
  WhoAmI: ({ view }): ReadonlyArray<ImageRef> => whoAmIBigScreen.picturesAhead(view),
  Quiz: ({ view }) => quizBigScreen.picturesAhead(view),
  Signal: ({ view }) => signalBigScreen.picturesAhead(view),
});
