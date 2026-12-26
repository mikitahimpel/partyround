import type { ReactNode } from "react";
import { type StyleProp, Text, type TextStyle } from "react-native";

import { stageColors } from "@partyround/display-model";
import { MONO_FONT_FAMILY, stageType, type StageTypeRole } from "@partyround/display-model";

type StageTextProps = {
  readonly role: StageTypeRole;
  readonly color?: string;
  readonly mono?: boolean;
  readonly numberOfLines?: number;
  /** Shrinks a long line to fit instead of cutting it, down to this share of the size. */
  readonly shrinkTo?: number;
  readonly style?: StyleProp<TextStyle>;
  readonly children: ReactNode;
};

const monoStyle: TextStyle = { fontFamily: MONO_FONT_FAMILY };

/** Text on the TV stage, in one of the mockups' sizes; numbers always use tabular figures. */
export function StageText({
  role,
  color = stageColors.text,
  mono = false,
  numberOfLines,
  shrinkTo,
  style,
  children,
}: StageTextProps) {
  return (
    <Text
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={shrinkTo !== undefined}
      minimumFontScale={shrinkTo}
      style={[stageType[role], { color, fontVariant: ["tabular-nums"] }, mono && monoStyle, style]}
    >
      {children}
    </Text>
  );
}
