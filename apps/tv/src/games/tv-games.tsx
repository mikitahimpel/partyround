import { quizTv } from "@partyround/game-quiz-tv";
import { signalTv } from "@partyround/game-signal-tv";
import { whoAmITv } from "@partyround/game-who-am-i-tv";
import type { Seats } from "@partyround/tv-ui";

import { GameStage } from "@partyround/display-screen";

type GameStageViewProps = {
  readonly stage: GameStage;
  readonly seats: Seats;
  readonly now: number;
  readonly timerEndsAt: number | null;
};

/** Each game draws its own stage; a new game adds one case here. */
export function GameStageView({ stage, ...props }: GameStageViewProps) {
  return GameStage.$match(stage, {
    WhoAmI: ({ view }) => <whoAmITv.Stage view={view} {...props} />,
    Quiz: ({ view }) => <quizTv.Stage view={view} {...props} />,
    Signal: ({ view }) => <signalTv.Stage view={view} {...props} />,
  });
}
