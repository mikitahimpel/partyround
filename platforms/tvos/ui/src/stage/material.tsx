import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { type MaterialName, type NativeShadow, nativeTokens } from "@partyround/tokens";

type MaterialProps = {
  /** Which of the shared materials: `surface` for a card, `raised` for the hero, `face` for a
      cream piece, `pressed` for one held down. The web draws the same from the same tokens. */
  readonly name: MaterialName;
  readonly radius: number;
  readonly fill: string;
  /** Layout of the outer box (size, margins, flex). */
  readonly style?: StyleProp<ViewStyle>;
  /** Layout of the inner, clipped box that holds the content. */
  readonly contentStyle?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
};

const toBoxShadow = (shadow: NativeShadow) => ({
  offsetX: shadow.offsetX,
  offsetY: shadow.offsetY,
  blurRadius: shadow.blurRadius,
  spreadDistance: shadow.spreadDistance,
  color: shadow.color,
  inset: shadow.inset,
});

/**
 * A material's light and shadow for a single view whose content isn't clipped (a chip, a grid
 * cell): the edge light paints over its fill, the shadow under it.
 */
export const materialShadow = (name: MaterialName) => nativeTokens.elevation[name].map(toBoxShadow);

/**
 * A rounded piece standing on one of the shared materials: light along its top edge and a soft
 * shadow under it, never a border or a coloured edge. The shadow below lives on an outer box,
 * so the inner one can clip its content to the corner; the edge light is an inset shadow on the
 * inner box, over its fill.
 */
export function Material({ name, radius, fill, style, contentStyle, children }: MaterialProps) {
  const layers = nativeTokens.elevation[name];
  const below = layers.filter((layer) => !layer.inset).map(toBoxShadow);
  const edge = layers.filter((layer) => layer.inset).map(toBoxShadow);
  return (
    <View style={[{ borderRadius: radius, boxShadow: below }, style]}>
      <View
        style={[
          styles.content,
          { borderRadius: radius, backgroundColor: fill, boxShadow: edge },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, overflow: "hidden" },
});
