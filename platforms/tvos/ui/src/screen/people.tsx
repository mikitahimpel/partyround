import type { Role } from "@partyround/schema";
import {
  FacePill,
  inkOn,
  type PillFace,
  playerColor,
  seatName,
  stageColors,
  StagePicture,
  StageText,
  type Seats,
} from "@partyround/tvos-ui";
import { StyleSheet, View } from "react-native";

const DOT_SIZE = 24;
const TURN_RING = 4;
const CARD_RADIUS = 32;
const HIDDEN_NAME = "?";
const ROLE_SHRINK = 0.6;
const PORTRAIT = { width: 148, height: 111 };
const PORTRAIT_RADIUS = 20;

type RoleCardProps = {
  readonly role: Role;
  readonly seats: Seats;
  readonly isTurn: boolean;
};

function Holder({ name, color, ink }: { name: string; color: string; ink: string }) {
  return (
    <View style={styles.holder}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <StageText role="body" color={ink} numberOfLines={1} style={styles.holderName}>
        {name}
      </StageText>
    </View>
  );
}

/**
 * A player's secret role: cream once it is known, dark with a "?" while it is hidden. The
 * server sends a portrait only with a name the room may see, so it never gives a role away.
 */
export function RoleCard({ role, seats, isTurn }: RoleCardProps) {
  const face: PillFace = role.name === null ? "dark" : "cream";
  const ink = inkOn(face);
  const color = playerColor(seats, role.createdTo);
  return (
    <View style={[styles.ring, isTurn && styles.turn]}>
      <FacePill edge={color} face={face} radius={CARD_RADIUS} style={styles.card}>
        {role.image !== undefined && (
          <StagePicture image={role.image} style={[styles.portrait, PORTRAIT]} />
        )}
        <View style={styles.copy}>
          <Holder name={seatName(seats, role.createdTo)} color={color} ink={ink} />
          <StageText role="label" color={ink} numberOfLines={1} shrinkTo={ROLE_SHRINK}>
            {role.name ?? HIDDEN_NAME}
          </StageText>
        </View>
      </FacePill>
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
  const face: PillFace = written ? "cream" : "dark";
  const ink = inkOn(face);
  const writer = seatName(seats, role.createdBy);
  const target = seatName(seats, role.createdTo);
  return (
    <FacePill edge={playerColor(seats, role.createdBy)} face={face} style={styles.pair}>
      <StageText role="chip" color={ink} numberOfLines={1} style={styles.holderName}>
        {writer}
      </StageText>
      <StageText role="body" color={written ? stageColors.inkMuted : stageColors.textMuted}>
        {written ? `wrote for ${target}` : `writes for ${target}`}
      </StageText>
    </FacePill>
  );
}

const styles = StyleSheet.create({
  ring: {
    borderRadius: CARD_RADIUS + TURN_RING * 2,
    borderWidth: TURN_RING,
    borderColor: "transparent",
    padding: TURN_RING,
  },
  turn: { borderColor: stageColors.coral },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    paddingHorizontal: 28,
    paddingVertical: 22,
  },
  copy: { flex: 1, gap: 8 },
  portrait: { marginLeft: -12, borderRadius: PORTRAIT_RADIUS },
  holder: { flexDirection: "row", alignItems: "center", gap: 12 },
  holderName: { flexShrink: 1 },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
  pair: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    height: 84,
    paddingHorizontal: 28,
  },
});
