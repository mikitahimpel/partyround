import type { Seat } from "@partyround/game-core";
import {
  enterSpring,
  playerColor,
  PlayerChip,
  QrCode,
  TV_HERO_FONT_SIZE,
  tvSpace,
  TvText,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { RoomCard } from "../display/tv-screen.ts";

const QR_SIZE = 380;
const CODE_TRACKING = 24;

type Seats = ReadonlyArray<Seat>;

const arrival = FadeInDown.springify()
  .dampingRatio(enterSpring.dampingRatio)
  .duration(enterSpring.duration);

function waitingLabel(seats: Seats): string {
  const ready = seats.filter((seat) => seat.readiness === "ready").length;
  const players = seats.length === 1 ? "1 player" : `${seats.length} players`;
  return `${players} in · ${ready} ready · the host starts when everyone is in`;
}

/** Before the game the whole screen is an invitation: the code, a QR code and who is in. */
export function LobbyStage({ room, seats }: { readonly room: RoomCard; readonly seats: Seats }) {
  return (
    <View style={styles.stage}>
      <View style={styles.join}>
        <View style={styles.joinCopy}>
          <TvText role="title-1">Join on your phone</TvText>
          <TvText role="display" style={styles.code}>
            {room.code}
          </TvText>
          <TvText role="title-3" tone="muted">
            {room.joinUrl.replace(/^https?:\/\//, "")}
          </TvText>
        </View>
        <QrCode value={room.joinUrl} size={QR_SIZE} />
      </View>
      <TvText role="title-3" tone="subtle">
        {waitingLabel(seats)}
      </TvText>
      <View style={styles.players}>
        {seats.map((seat) => (
          <Animated.View key={seat.playerId} entering={arrival}>
            <PlayerChip
              name={seat.name}
              color={playerColor(seats, seat.playerId)}
              dimmed={seat.presence === "offline"}
            />
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: tvSpace(6) },
  join: { flexDirection: "row", alignItems: "center", gap: tvSpace(24) },
  joinCopy: { flex: 1, gap: tvSpace(4) },
  code: {
    fontSize: TV_HERO_FONT_SIZE,
    lineHeight: TV_HERO_FONT_SIZE,
    letterSpacing: CODE_TRACKING,
  },
  players: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(3) },
});
