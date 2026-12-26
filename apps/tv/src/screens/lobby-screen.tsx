import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { Session } from "../display/display-model.ts";
import { enterSpring, playerColor, TV_HERO_FONT_SIZE, tvSpace } from "../theme/index.ts";
import { PlayerChip } from "../ui/player-chip.tsx";
import { QrCode } from "../ui/qr-code.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { TvText } from "../ui/tv-text.tsx";

const QR_SIZE = 360;
const CODE_TRACKING = 24;

const arrival = FadeInDown.springify()
  .dampingRatio(enterSpring.dampingRatio)
  .duration(enterSpring.duration);

function waitingLabel(count: number): string {
  if (count === 1) {
    return "1 player in · waiting for the host to start";
  }
  return `${count} players in · waiting for the host to start`;
}

export function LobbyScreen({ session }: { readonly session: Session }) {
  const { room, seats } = session;
  return (
    <ScreenFrame>
      <TvText role="title-2" tone="muted">
        {room.gameTitle}
      </TvText>
      <View style={styles.join}>
        <View style={styles.joinCopy}>
          <TvText role="title-1">Join on your phone</TvText>
          <TvText role="display" style={styles.code}>
            {room.joinCode}
          </TvText>
          <TvText role="title-3" tone="muted">
            {room.joinUrl.replace("https://", "")}
          </TvText>
        </View>
        <QrCode value={room.joinUrl} size={QR_SIZE} />
      </View>
      <TvText role="title-3" tone="subtle">
        {waitingLabel(seats.length)}
      </TvText>
      <View style={styles.players}>
        {seats.map((seat) => (
          <Animated.View key={seat.playerId} entering={arrival}>
            <PlayerChip name={seat.name} color={playerColor(seats, seat.playerId)} />
          </Animated.View>
        ))}
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  join: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(24),
    marginVertical: tvSpace(8),
  },
  joinCopy: { flex: 1, gap: tvSpace(4) },
  code: {
    fontSize: TV_HERO_FONT_SIZE,
    lineHeight: TV_HERO_FONT_SIZE,
    letterSpacing: CODE_TRACKING,
  },
  players: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(3), marginTop: tvSpace(4) },
});
