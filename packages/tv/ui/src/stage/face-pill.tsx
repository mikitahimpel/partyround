import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { stageColors } from "@partyround/display-model";

export type PillFace = "cream" | "dark" | "open";

type FacePillProps = {
  /** The thick bottom edge, in the answer's or player's colour, like a game piece's base. */
  readonly edge: string;
  readonly face?: PillFace;
  readonly edgeWidth?: number;
  readonly radius?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
};

const DEFAULT_EDGE_WIDTH = 10;
const DEFAULT_RADIUS = 48;

const faceColors: Readonly<Record<PillFace, string>> = {
  cream: stageColors.cream,
  dark: stageColors.pillDark,
  open: stageColors.card,
};

/** Ink for text laid on a pill face of this kind. */
export const inkOn = (face: PillFace): string =>
  face === "cream" ? stageColors.ink : stageColors.text;

/** A cream (or dark) face with a coloured base: answers, standings, roles and words. */
export function FacePill({
  edge,
  face = "cream",
  edgeWidth = DEFAULT_EDGE_WIDTH,
  radius = DEFAULT_RADIUS,
  style,
  children,
}: FacePillProps) {
  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: faceColors[face],
          borderBottomColor: edge,
          borderBottomWidth: edgeWidth,
          borderRadius: radius,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { overflow: "hidden" },
});
