import { useAtomValue } from "@effect/atom-react";
import type { ConnectionState } from "@partyround/client-session";
import { Board, tvSpace } from "@partyround/tv-ui";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet, View } from "react-native";

import { type RoomCard, RoomStage } from "../display/tv-screen.ts";
import { boardOf } from "../games/tv-games.tsx";
import { nowAtom } from "../state/display-atoms.ts";
import { ConnectionBanner } from "../ui/connection-banner.tsx";
import { RoomHeader } from "../ui/room-header.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { SideRail } from "../ui/side-rail.tsx";
import { TimerBadge } from "../ui/timer-badge.tsx";
import { StageView } from "./stage-view.tsx";

type RoomScreenProps = {
  readonly room: RoomCard;
  readonly connection: ConnectionState;
  readonly stage: RoomStage;
};

const timerEndOf = RoomStage.$match({
  Waiting: () => null,
  Lobby: () => null,
  Starting: () => null,
  Playing: ({ timerEndsAt }) => timerEndsAt,
  Finished: () => null,
});

// The lobby and the countdown fill the screen; a running game keeps the join code in a rail.
const railBoardOf = RoomStage.$match({
  Waiting: () => null,
  Lobby: () => null,
  Starting: () => null,
  Playing: ({ game, seats }): Board => boardOf(game, seats),
  Finished: ({ game, seats }): Board => boardOf(game, seats),
});

export function RoomScreen({ room, connection, stage }: RoomScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const timerEndsAt = timerEndOf(stage);
  const timer = timerEndsAt === null ? undefined : <TimerBadge endsAt={timerEndsAt} now={now} />;
  const railBoard = railBoardOf(stage);
  return (
    <ScreenFrame header={<RoomHeader room={room} connection={connection} timer={timer} />}>
      <ConnectionBanner connection={connection} />
      <View style={styles.body}>
        <View style={styles.stage}>
          <StageView room={room} stage={stage} now={now} />
        </View>
        {railBoard !== null && <SideRail room={room} board={railBoard} />}
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, flexDirection: "row", gap: tvSpace(12) },
  stage: { flex: 1 },
});
