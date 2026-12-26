import { quizTvModel } from "@partyround/game-quiz-tv/model";
import { signalTvModel } from "@partyround/game-signal-tv/model";
import { whoAmITvModel } from "@partyround/game-who-am-i-tv/model";
import type { Board, Seats } from "@partyround/tv-ui/model";

import { GameStage } from "../display/tv-screen.ts";

/** Each game ships its own TV model; a new game adds one case to each match below. */
export const gameTitleOf = GameStage.$match({
  WhoAmI: () => whoAmITvModel.title,
  Quiz: () => quizTvModel.title,
  Signal: () => signalTvModel.title,
});

export const gameEyebrowOf = GameStage.$match({
  WhoAmI: ({ view }) => whoAmITvModel.eyebrow(view),
  Quiz: ({ view }) => quizTvModel.eyebrow(view),
  Signal: ({ view }) => signalTvModel.eyebrow(view),
});

export const boardOf = (stage: GameStage, seats: Seats): Board =>
  GameStage.$match(stage, {
    WhoAmI: ({ view }) => whoAmITvModel.board(view, seats),
    Quiz: ({ view }) => quizTvModel.board(view, seats),
    Signal: ({ view }) => signalTvModel.board(view, seats),
  });
