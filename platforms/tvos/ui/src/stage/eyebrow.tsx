import { StyleSheet, View } from "react-native";

import { type MarkName, stageColors, stageMarkSize } from "@partyround/display-model";
import { Mark } from "../props/mark.tsx";
import { StageText } from "./stage-text.tsx";

const DOT_SIZE = 12;
const GAP = 12;

type EyebrowProps = {
  readonly label: string;
  /** Coral for the screen itself, green a live room, amber and red a connection in trouble. */
  readonly dot?: string;
  /** A game's token or the logo, in place of the dot. */
  readonly mark?: MarkName;
};

/** A small-caps label led by a coloured dot or a mark, as on the website's section labels. */
export function Eyebrow({ label, dot = stageColors.coral, mark }: EyebrowProps) {
  return (
    <View style={styles.row}>
      {mark === undefined ? (
        <View style={[styles.dot, { backgroundColor: dot }]} />
      ) : (
        <Mark name={mark} size={stageMarkSize.eyebrow} />
      )}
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
