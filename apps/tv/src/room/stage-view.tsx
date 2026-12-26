import type { ConnectionState } from "@partyround/client-session";

import { type RoomCard, RoomStage } from "../display/tv-screen.ts";
import { boardOf } from "../games/game-models.ts";
import { GameStageView } from "../games/tv-games.tsx";
import { joiningLook, offlineLook } from "../screens/status-looks.ts";
import { StatusStage } from "../screens/status-screens.tsx";
import { CountdownStage } from "./countdown-stage.tsx";
import { LobbyStage } from "./lobby-stage.tsx";
import { PodiumStage } from "./podium-stage.tsx";

type StageViewProps = {
  readonly room: RoomCard;
  readonly connection: ConnectionState;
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
  return <GameStageView stage={stage.game} seats={stage.seats} now={now} timerEndsAt={null} />;
}

function WaitingStage({ connection }: { readonly connection: ConnectionState }) {
  const look = connection._tag === "Closed" ? offlineLook : joiningLook;
  return <StatusStage look={look} />;
}

export function StageView({ room, connection, stage, now }: StageViewProps) {
  return RoomStage.$match(stage, {
    Waiting: () => <WaitingStage connection={connection} />,
    Lobby: ({ seats }) => <LobbyStage room={room} seats={seats} />,
    Starting: ({ startsAt }) => (
      <CountdownStage gameTitle={room.gameTitle} startsAt={startsAt} now={now} />
    ),
    Playing: ({ game, seats, timerEndsAt }) => (
      <GameStageView stage={game} seats={seats} now={now} timerEndsAt={timerEndsAt} />
    ),
    Finished: (finished) => <FinishedStage stage={finished} now={now} />,
  });
}
