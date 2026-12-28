import { picturesAheadOf, stageScreenOf, type GameStage } from "@partyround/client-display";
import { StageScreenView, usePreloadPictures, type Seats } from "@partyround/tvos-ui";

type GameStageViewProps = {
  readonly stage: GameStage;
  readonly seats: Seats;
  readonly now: number;
  readonly timerEndsAt: number | null;
};

/** Every game draws through the screen primitives; nothing here knows one game from another. */
export function GameStageView({ stage, seats, now, timerEndsAt }: GameStageViewProps) {
  usePreloadPictures(picturesAheadOf(stage));
  const screen = stageScreenOf(stage, { seats, timerEndsAt });
  return <StageScreenView screen={screen} seats={seats} now={now} />;
}
