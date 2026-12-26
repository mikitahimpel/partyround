import { TvText } from "@partyround/tv-ui";

import { type RoomCard, RoomStage } from "../display/tv-screen.ts";
import { boardOf, GameStageView } from "../games/tv-games.tsx";
import { LobbyStage } from "./lobby-stage.tsx";
import { PodiumStage } from "./podium-stage.tsx";
import { StartingStage } from "./starting-stage.tsx";

type StageViewProps = {
  readonly room: RoomCard;
  readonly stage: RoomStage;
  readonly now: number;
};

type Finished = Extract<RoomStage, { readonly _tag: "Finished" }>;

// A game with points ends on a podium; one without (Who Am I) ends on its own last view.
function FinishedStage({ stage, now }: { readonly stage: Finished; readonly now: number }) {
  const board = boardOf(stage.game, stage.seats);
  if (board._tag === "Scores") {
    return <PodiumStage rows={board.rows} />;
  }
  return <GameStageView stage={stage.game} seats={stage.seats} now={now} />;
}

export function StageView({ room, stage, now }: StageViewProps) {
  return RoomStage.$match(stage, {
    Waiting: () => (
      <TvText role="title-1" tone="muted">
        Joining the room…
      </TvText>
    ),
    Lobby: ({ seats }) => <LobbyStage room={room} seats={seats} />,
    Starting: ({ startsAt }) => (
      <StartingStage gameTitle={room.gameTitle} startsAt={startsAt} now={now} />
    ),
    Playing: ({ game, seats }) => <GameStageView stage={game} seats={seats} now={now} />,
    Finished: (finished) => <FinishedStage stage={finished} now={now} />,
  });
}
