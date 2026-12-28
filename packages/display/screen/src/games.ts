import { quizDisplay } from "@partyround/game-quiz-display";
import { signalDisplay } from "@partyround/game-signal-display";
import { whoAmIDisplay } from "@partyround/game-who-am-i-display";
import type { Board, Seats } from "@partyround/display-model";

import { GameStage } from "./tv-screen.ts";

/** Each game ships its own TV model; a new game adds one case to each match below. */
export const gameTitleOf = GameStage.$match({
  WhoAmI: () => whoAmIDisplay.title,
  Quiz: () => quizDisplay.title,
  Signal: () => signalDisplay.title,
});

export const gameEyebrowOf = GameStage.$match({
  WhoAmI: ({ view }) => whoAmIDisplay.eyebrow(view),
  Quiz: ({ view }) => quizDisplay.eyebrow(view),
  Signal: ({ view }) => signalDisplay.eyebrow(view),
});

export const boardOf = (stage: GameStage, seats: Seats): Board =>
  GameStage.$match(stage, {
    WhoAmI: ({ view }) => whoAmIDisplay.board(view, seats),
    Quiz: ({ view }) => quizDisplay.board(view, seats),
    Signal: ({ view }) => signalDisplay.board(view, seats),
  });
