import { quizTv } from "@partyround/game-quiz-tv";
import { signalTv } from "@partyround/game-signal-tv";
import { whoAmITv } from "@partyround/game-who-am-i-tv";
import type { Board, Seats } from "@partyround/tv-ui";

import { GameStage } from "../display/tv-screen.ts";

/** Each game ships its own TV view; a new game adds one case to each match below. */
export const gameTitleOf = GameStage.$match({
  WhoAmI: () => whoAmITv.title,
  Quiz: () => quizTv.title,
  Signal: () => signalTv.title,
});

export const boardOf = (stage: GameStage, seats: Seats): Board =>
  GameStage.$match(stage, {
    WhoAmI: ({ view }) => whoAmITv.board(view, seats),
    Quiz: ({ view }) => quizTv.board(view, seats),
    Signal: ({ view }) => signalTv.board(view, seats),
  });

type GameStageViewProps = {
  readonly stage: GameStage;
  readonly seats: Seats;
  readonly now: number;
};

export function GameStageView({ stage, seats, now }: GameStageViewProps) {
  return GameStage.$match(stage, {
    WhoAmI: ({ view }) => <whoAmITv.Stage view={view} seats={seats} now={now} />,
    Quiz: ({ view }) => <quizTv.Stage view={view} seats={seats} now={now} />,
    Signal: ({ view }) => <signalTv.Stage view={view} seats={seats} now={now} />,
  });
}
