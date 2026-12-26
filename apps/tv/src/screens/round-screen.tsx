import { StyleSheet, View } from "react-native";

import type { Round, Session } from "../display/display-model.ts";
import type { GameView } from "../games/game-view.ts";
import { GameViewSlot } from "../games/game-view-slot.tsx";
import { tvSpace } from "../theme/index.ts";
import { CountdownBar } from "../ui/countdown-bar.tsx";
import { RoomHeader } from "../ui/room-header.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";

type RoundScreenProps = {
  readonly session: Session;
  readonly round: Round;
  readonly view: GameView;
};

export function RoundScreen({ session, round, view }: RoundScreenProps) {
  return (
    <ScreenFrame header={<RoomHeader room={session.room} round={round} />}>
      <CountdownBar round={round} />
      <View style={styles.slot}>
        <GameViewSlot game={view} seats={session.seats} />
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, marginTop: tvSpace(6) },
});
