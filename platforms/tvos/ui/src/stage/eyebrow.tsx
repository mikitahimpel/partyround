import { StyleSheet, View } from "react-native";

import { stageColors } from "@partyround/display-model";
import { StageText } from "./stage-text.tsx";

const DOT_SIZE = 12;
const GAP = 12;

type EyebrowProps = {
  readonly label: string;
  /** Coral marks the game, green a live room, amber and red a connection in trouble. */
  readonly dot?: string;
};

/** A small-caps label led by a coloured dot, as on the website's section labels. */
export function Eyebrow({ label, dot = stageColors.coral }: EyebrowProps) {
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <StageText role="eyebrow" color={stageColors.textMuted} numberOfLines={1}>
        {label.toUpperCase()}
      </StageText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: GAP },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
});
