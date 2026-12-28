import {
  Eyebrow,
  fitCodeSize,
  LOBBY_CODE_WIDTH,
  OpenSeatChip,
  playerColor,
  QrCode,
  SeatChip,
  stageColors,
  StageText,
  type Seats,
} from "@partyround/tvos-ui";
import { StyleSheet, View } from "react-native";

import { type RoomCard, hostOf, SeatSlot, seatSlotsOf } from "@partyround/client-display";
import { HeroCard } from "../ui/hero-card.tsx";

const QR_SIZE = 220;
const CODE_FONT_SIZE = 168;
const CODE_TRACKING = 6;
const BADGE_COUNT_SIZE = 56;

function SeatsTaken({ taken, limit }: { readonly taken: number; readonly limit: number }) {
  return (
    <View style={styles.badge}>
      <StageText role="eyebrow" color={stageColors.textMuted}>
        SEATS TAKEN
      </StageText>
      <StageText role="title" style={styles.badgeCount}>
        {taken}{" "}
        <StageText role="title" color={stageColors.textFaint} style={styles.badgeCount}>
          / {limit}
        </StageText>
      </StageText>
    </View>
  );
}

function Invitation({ room }: { readonly room: RoomCard }) {
  return (
    <View style={styles.copy}>
      <Eyebrow label="Lobby live" dot={stageColors.live} />
      <StageText role="headline">{"Grab your phone\nand join the room."}</StageText>
      <View style={styles.join}>
        <View style={styles.codeColumn}>
          <StageText role="body" color={stageColors.textMuted}>
            {hostOf(room.joinUrl)} · code
          </StageText>
          <StageText role="hero" mono numberOfLines={1} style={codeStyle(room.code)}>
            {room.code}
          </StageText>
        </View>
        <QrCode value={room.joinUrl} size={QR_SIZE} />
      </View>
    </View>
  );
}

const renderSlot = (seats: Seats) =>
  SeatSlot.$match({
    Taken: ({ seat }) => (
      <SeatChip
        name={seat.name}
        color={playerColor(seats, seat.playerId)}
        away={seat.presence === "offline"}
      />
    ),
    Open: () => <OpenSeatChip label="Open seat" />,
    More: ({ count }) => <OpenSeatChip label={`+${count} more`} />,
  });

function SeatRow({ room, seats }: { readonly room: RoomCard; readonly seats: Seats }) {
  const render = renderSlot(seats);
  return (
    <View style={styles.seats}>
      {seatSlotsOf(seats, room.seatLimit).map((slot, index) => (
        <View key={slot._tag === "Taken" ? slot.seat.playerId : `slot-${index}`}>
          {render(slot)}
        </View>
      ))}
      <StageText role="body" color={stageColors.textMuted} style={styles.note}>
        The host starts when everyone is in
      </StageText>
    </View>
  );
}

/** Before the game the whole screen is an invitation: the code, a QR code and who is in. */
export function LobbyStage({ room, seats }: { readonly room: RoomCard; readonly seats: Seats }) {
  const badge = <SeatsTaken taken={seats.length} limit={room.seatLimit} />;
  return (
    <View style={styles.stage}>
      <View style={styles.top}>
        <Invitation room={room} />
        <HeroCard prop="game-room-hero" badge={badge} />
      </View>
      <SeatRow room={room} seats={seats} />
    </View>
  );
}

// A six-letter room code shrinks to stay on one line beside the QR code.
const codeStyle = (code: string) => {
  const size = fitCodeSize({
    code,
    width: LOBBY_CODE_WIDTH,
    size: CODE_FONT_SIZE,
    tracking: CODE_TRACKING,
  });
  return {
    fontSize: size,
    lineHeight: size,
    fontWeight: "700",
    letterSpacing: CODE_TRACKING,
  } as const;
};

const styles = StyleSheet.create({
  stage: { flex: 1, gap: 36 },
  top: { flex: 1, flexDirection: "row", gap: 48 },
  copy: { flex: 1, justifyContent: "center", gap: 28 },
  join: { flexDirection: "row", alignItems: "center", gap: 40, marginTop: 12 },
  codeColumn: { gap: 6 },
  badge: {
    gap: 6,
    paddingHorizontal: 28,
    paddingVertical: 22,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: stageColors.cardBorder,
    backgroundColor: stageColors.cardSunken,
  },
  badgeCount: { fontSize: BADGE_COUNT_SIZE, lineHeight: BADGE_COUNT_SIZE * 1.1 },
  seats: { flexDirection: "row", alignItems: "center", gap: 18 },
  note: { marginLeft: "auto" },
});
