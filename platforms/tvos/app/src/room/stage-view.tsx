import type { ConnectionState } from "@partyround/client-session";

import {
  FinishedScene,
  finishedSceneOf,
  type RoomCard,
  RoomStage,
  waitingLookOf,
} from "@partyround/client-display";
import { GameStageView } from "../games/game-stage-view.tsx";
import { StatusStage } from "../screens/status-screens.tsx";
import { tvLooks } from "../state/display-atoms.ts";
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

function FinishedStage({ stage, now }: { readonly stage: Finished; readonly now: number }) {
  return FinishedScene.$match(finishedSceneOf(stage), {
    Podium: ({ rows }) => <PodiumStage rows={rows} />,
    LastView: ({ game }) => (
      <GameStageView stage={game} seats={stage.seats} now={now} timerEndsAt={null} />
    ),
  });
}

function WaitingStage({ connection }: { readonly connection: ConnectionState }) {
  return <StatusStage look={waitingLookOf(tvLooks, connection)} />;
}

export function StageView({ room, connection, stage, now }: StageViewProps) {
  return RoomStage.$match(stage, {
    Waiting: () => <WaitingStage connection={connection} />,
    SwitchingGame: () => <StatusStage look={tvLooks.switchingGame} />,
    Lobby: ({ seats }) => <LobbyStage room={room} seats={seats} />,
    Starting: ({ startsAt }) => (
      <CountdownStage gameTitle={room.gameTitle} mode={room.mode} startsAt={startsAt} now={now} />
    ),
    Playing: ({ game, seats, timerEndsAt }) => (
      <GameStageView stage={game} seats={seats} now={now} timerEndsAt={timerEndsAt} />
    ),
    Finished: (finished) => <FinishedStage stage={finished} now={now} />,
  });
}
