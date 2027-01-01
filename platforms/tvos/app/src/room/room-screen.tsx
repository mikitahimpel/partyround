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
import { RoomLocaleProvider, useDeviceLocale } from "../i18n/use-tv-copy.ts";
import { HostBar } from "../remote/host-bar.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { RoomHeader } from "./room-header.tsx";
import { StageView } from "./stage-view.tsx";

type RoomScreenProps = {
  readonly room: RoomCard;
  readonly connection: ConnectionState;
  readonly stage: RoomStage;
};

// Settings wait for the lobby or a pause: during a game the button only takes a header slot.
const settingsShownIn = (stage: RoomStage): boolean =>
  stage._tag !== "Playing" && stage._tag !== "Starting";

export function RoomScreen({ room, connection, stage }: RoomScreenProps) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  // The room's language, set by its host, in every stage: a pack in another language changes
  // only its questions, so the next game never switches the TV. The device's when the room
  // does not say.
  const device = useDeviceLocale();
  const locale = room.language ?? device;
  const header = roomHeaderOf(room, connection, stage, gameEyebrowOf, locale);
  return (
    <RoomLocaleProvider value={locale}>
      <ScreenFrame
        header={<RoomHeader header={header} />}
        footer={<HostBar />}
        settings={settingsShownIn(stage)}
      >
        <Animated.View
          key={stageKeyOf(stage)}
          entering={stageEnter}
          exiting={stageExit}
          style={styles.stage}
        >
          <StageView room={room} connection={connection} stage={stage} now={now} />
        </Animated.View>
      </ScreenFrame>
    </RoomLocaleProvider>
  );
}

// Stages overlap while one leaves and the next arrives, so the change reads as one move.
const styles = StyleSheet.create({
  stage: { ...StyleSheet.absoluteFill },
});
