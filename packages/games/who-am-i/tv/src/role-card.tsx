import type { Role } from "@partyround/schema";
import {
  playerColor,
  SeatDisc,
  seatName,
  tvColors,
  tvRadius,
  tvSpace,
  TvText,
  type Seats,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

const DISC_SIZE = 36;
const HIDDEN_NAME = "?";
// Three cards a row fill the stage beside the rail; up to twelve players still fit on screen.
const CARD_BASIS = "31%";

type RoleCardProps = {
  readonly role: Role;
  readonly seats: Seats;
  readonly isTurn: boolean;
};

export function RoleCard({ role, seats, isTurn }: RoleCardProps) {
  const hidden = role.name === null;
  return (
    <View style={[styles.card, role.isGuessed && styles.guessed, isTurn && styles.turn]}>
      <View style={styles.holder}>
        <SeatDisc color={playerColor(seats, role.createdTo)} size={DISC_SIZE} />
        <TvText role="title-3" tone="muted" numberOfLines={1} style={styles.name}>
          {seatName(seats, role.createdTo)}
        </TvText>
      </View>
      <TvText role="title-2" tone={hidden ? "subtle" : "default"} numberOfLines={2}>
        {role.name ?? HIDDEN_NAME}
      </TvText>
    </View>
  );
}

type PairCardProps = {
  readonly role: Role;
  readonly seats: Seats;
  readonly written: boolean;
};

/** While roles are written the TV shows who writes for whom, never the role itself. */
export function PairCard({ role, seats, written }: PairCardProps) {
  const target = seatName(seats, role.createdTo);
  return (
    <View style={[styles.card, written && styles.guessed]}>
      <View style={styles.holder}>
        <SeatDisc color={playerColor(seats, role.createdBy)} size={DISC_SIZE} />
        <TvText role="title-3" numberOfLines={1} style={styles.name}>
          {seatName(seats, role.createdBy)}
        </TvText>
      </View>
      <TvText role="title-3" tone={written ? "success" : "muted"} numberOfLines={1}>
        {written ? `wrote for ${target}` : `writes for ${target}`}
      </TvText>
    </View>
  );
}

const TURN_BORDER_WIDTH = 4;

const styles = StyleSheet.create({
  card: {
    flexBasis: CARD_BASIS,
    flexGrow: 0,
    gap: tvSpace(2),
    padding: tvSpace(5),
    borderRadius: tvRadius("2xl"),
    borderWidth: TURN_BORDER_WIDTH,
    borderColor: "transparent",
    backgroundColor: tvColors.surface,
  },
  guessed: { backgroundColor: tvColors["success-soft"] },
  turn: { borderColor: tvColors.accent },
  holder: { flexDirection: "row", alignItems: "center", gap: tvSpace(3) },
  name: { flex: 1 },
});
