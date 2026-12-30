import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { stageColors } from "@partyround/display-model";
import { itemEnter } from "./motion.ts";
import { StageText } from "./stage-text.tsx";
import { materialShadow } from "./material.tsx";

const CHIP_HEIGHT = 84;
const DOT_SIZE = 36;
const AWAY_OPACITY = 0.45;

type SeatChipProps = {
  readonly name: string;
  readonly color: string;
  readonly away?: boolean;
};

/** A taken seat in the lobby: the player's colour and name. */
export function SeatChip({ name, color, away = false }: SeatChipProps) {
  return (
    <Animated.View entering={itemEnter}>
      <View style={[styles.chip, away && styles.away]}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <StageText role="chip" numberOfLines={1}>
          {name}
        </StageText>
      </View>
    </Animated.View>
  );
}

/** A seat still free, drawn quieter so the row shows how many more can join. */
export function OpenSeatChip({ label }: { readonly label: string }) {
  return (
    <View style={[styles.chip, styles.open]}>
      <View style={[styles.dot, { backgroundColor: stageColors.textFaint }]} />
      <StageText role="chip" color={stageColors.textFaint} numberOfLines={1}>
        {label}
      </StageText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    height: CHIP_HEIGHT,
    paddingLeft: 24,
    paddingRight: 32,
    borderRadius: CHIP_HEIGHT / 2,
    backgroundColor: stageColors.cardRaised,
    boxShadow: materialShadow("surface"),
  },
  /* A free seat is a quiet hollow in the row, not a piece standing on it. */
  open: { backgroundColor: stageColors.openSeat, boxShadow: [] },
  away: { opacity: AWAY_OPACITY },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
});
