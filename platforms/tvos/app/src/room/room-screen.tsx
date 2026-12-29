import { useAtomValue } from "@effect/atom-react";
import type { ConnectionState } from "@partyround/client-session";
import { stageEnter, stageExit } from "@partyround/tvos-ui";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";

import {
  gameEyebrowOf,
  nowAtom,
  type RoomCard,
  type RoomStage,
  roomHeaderOf,
  stageKeyOf,
} from "@partyround/client-display";
import { useTvLocale } from "../i18n/use-tv-copy.ts";
import { HostBar } from "../remote/host-bar.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { RoomHeader } from "./room-header.tsx";
import { StageView } from "./stage-view.tsx";

type RoomScreenProps = {
  readonly room: RoomCard;
  readonly connection: ConnectionState;
  readonly stage: RoomStage;
};

export function RoomScreen({ room, connection, stage }: RoomScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const header = roomHeaderOf(room, connection, stage, gameEyebrowOf, useTvLocale());
  return (
    <ScreenFrame header={<RoomHeader header={header} />} footer={<HostBar />}>
      <Animated.View
        key={stageKeyOf(stage)}
        entering={stageEnter}
        exiting={stageExit}
        style={styles.stage}
      >
        <StageView room={room} connection={connection} stage={stage} now={now} />
      </Animated.View>
    </ScreenFrame>
  );
}

// Stages overlap while one leaves and the next arrives, so the change reads as one move.
const styles = StyleSheet.create({
  stage: { ...StyleSheet.absoluteFill },
});
