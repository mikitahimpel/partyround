import { StyleSheet, View } from "react-native";

import type { Round, Session, Standing } from "../display/display-model.ts";
import type { GameView } from "../games/game-view.ts";
import { GameViewSlot } from "../games/game-view-slot.tsx";
import { tvSpace } from "../theme/index.ts";
import { RoomHeader } from "../ui/room-header.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { StandingsList } from "../ui/standings-list.tsx";
import { TvText } from "../ui/tv-text.tsx";

const REVEAL_STANDINGS = 5;
const STANDINGS_WIDTH = 640;

type RevealScreenProps = {
  readonly session: Session;
  readonly round: Round;
  readonly view: GameView;
  readonly standings: ReadonlyArray<Standing>;
};

export function RevealScreen({ session, round, view, standings }: RevealScreenProps) {
  return (
    <ScreenFrame header={<RoomHeader room={session.room} round={round} />}>
      <View style={styles.layout}>
        <View style={styles.slot}>
          <GameViewSlot game={view} seats={session.seats} />
        </View>
        <View style={styles.standings}>
          <TvText role="title-2" tone="muted">
            This round
          </TvText>
          <StandingsList
            standings={standings.slice(0, REVEAL_STANDINGS)}
            seats={session.seats}
            showGains
          />
        </View>
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, flexDirection: "row", gap: tvSpace(12) },
  slot: { flex: 1 },
  standings: { width: STANDINGS_WIDTH, gap: tvSpace(4), justifyContent: "center" },
});
