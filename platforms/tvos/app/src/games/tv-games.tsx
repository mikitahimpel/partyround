import { quizTv } from "@partyround/tvos-quiz";
import { signalTv } from "@partyround/tvos-signal";
import { whoAmITv } from "@partyround/tvos-who-am-i";
import type { Seats } from "@partyround/tvos-ui";

import { GameStage } from "@partyround/client-display";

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
