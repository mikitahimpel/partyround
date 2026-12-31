import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { stageColors } from "@partyround/display-model";
import { nativeTokens } from "@partyround/tokens";

import { Material } from "./material.tsx";

export type PillFace = "cream" | "dark" | "open";

type FacePillProps = {
  readonly face?: PillFace;
  readonly radius?: number;
  /** A colour in place of the face's own, e.g. the right answer lit in its answer colour. */
  readonly fill?: string;
  /** Layout of the pill's content: direction, padding, gaps, height. */
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
};

const DEFAULT_RADIUS = nativeTokens.radius.hero;

const faceColors: Readonly<Record<PillFace, string>> = {
  cream: stageColors.cream,
  dark: stageColors.pillDark,
  open: stageColors.card,
};

/** Ink for text laid on a pill face of this kind. */
export const inkOn = (face: PillFace): string =>
  face === "cream" ? stageColors.ink : stageColors.text;

/**
 * A cream (or dark) piece on the shared material: answers, standings, roles and words. It has
 * no coloured edge; an answer's or a player's colour rides on its key or its AccentDot.
 */
export function FacePill({
  face = "cream",
  radius = DEFAULT_RADIUS,
  fill,
  style,
  children,
}: FacePillProps) {
  return (
    <Material
      name={face === "cream" ? "face" : "surface"}
      radius={radius}
      fill={fill ?? faceColors[face]}
      style={outerOf(style)}
      contentStyle={style}
    >
      {children}
    </Material>
  );
}

/**
 * A pill told to fill its cell (`flex`) must fill it with its shadow too: the flex part of the
 * caller's style goes to the outer box as well as the content.
 */
const outerOf = (style: StyleProp<ViewStyle>): ViewStyle => {
  const { flex, flexGrow, flexShrink, flexBasis, alignSelf } = StyleSheet.flatten(style) ?? {};
  return { flex, flexGrow, flexShrink, flexBasis, alignSelf };
};

const DOT_SIZE = 18;

/** A player's or an answer's colour, as a dot before its name. */
export function AccentDot({
  color,
  size = DOT_SIZE,
}: {
  readonly color: string;
  readonly size?: number;
}) {
  return (
    <View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: { flexShrink: 0 },
});
