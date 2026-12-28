import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { stageColors } from "@partyround/display-model";

const CARD_RADIUS = 40;
const CARD_BORDER = 2;

/** The warm card a hero prop stands in, as on the website's showcase panels. */
export function StageCard({
  style,
  children,
}: {
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: CARD_RADIUS,
    borderWidth: CARD_BORDER,
    borderColor: stageColors.cardBorder,
    backgroundColor: stageColors.card,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
});
