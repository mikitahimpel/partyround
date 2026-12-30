import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, type ViewStyle } from "react-native";

import { stageColors } from "@partyround/display-model";
import { nativeTokens } from "@partyround/tokens";

import { Material } from "./material.tsx";

/** The warm card a hero prop stands in, on the raised material, as the web's hero card. */
export function StageCard({
  style,
  children,
}: {
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}) {
  return (
    <Material
      name="raised"
      radius={nativeTokens.radius.hero}
      fill={stageColors.card}
      style={style}
      contentStyle={styles.content}
    >
      {children}
    </Material>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: "center", justifyContent: "center" },
});
