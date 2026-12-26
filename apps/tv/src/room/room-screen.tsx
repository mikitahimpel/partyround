import { useAtomValue } from "@effect/atom-react";
import type { ConnectionState } from "@partyround/client-session";
import { stageEnter, stageExit } from "@partyround/tv-ui";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";

import type { RoomCard, RoomStage } from "../display/tv-screen.ts";
import { gameEyebrowOf } from "../games/game-models.ts";
import { nowAtom } from "../state/display-atoms.ts";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { RoomHeader } from "./room-header.tsx";
import { roomHeaderOf } from "./room-header-model.ts";
import { stageKeyOf } from "./stage-key.ts";
import { StageView } from "./stage-view.tsx";

type RoomScreenProps = {
  readonly room: RoomCard;
  readonly connection: ConnectionState;
  readonly stage: RoomStage;
};

export function RoomScreen({ room, connection, stage }: RoomScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const header = roomHeaderOf(room, connection, stage, gameEyebrowOf);
  return (
    <ScreenFrame header={<RoomHeader header={header} />}>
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
