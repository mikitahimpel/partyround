import { StyleSheet, View } from "react-native";

import { TV_ROUND_RADIUS, tvColors, tvSpace } from "../theme/index.ts";
import { TvText } from "./tv-text.tsx";

const AVATAR_SIZE = 56;

type PlayerChipProps = {
  readonly name: string;
  readonly color: string;
  readonly dimmed?: boolean;
};

/** Players have no pictures; the seat colour disc is their permanent mark. */
export function PlayerChip({ name, color, dimmed = false }: PlayerChipProps) {
  return (
    <View style={[styles.chip, dimmed && styles.dimmed]}>
      <View style={[styles.avatar, { backgroundColor: color }]} />
      <TvText role="title-3" numberOfLines={1}>
        {name}
      </TvText>
    </View>
  );
}

const DIMMED_OPACITY = 0.4;

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(3),
    paddingLeft: tvSpace(2),
    paddingRight: tvSpace(6),
    paddingVertical: tvSpace(2),
    borderRadius: TV_ROUND_RADIUS,
    backgroundColor: tvColors.surface,
  },
  dimmed: { opacity: DIMMED_OPACITY },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
});
