import type { ReactNode } from "react";
import { type StyleProp, Text, type TextStyle } from "react-native";

import { tvColors, tvTypeScale, type TypeRole } from "../theme/index.ts";

export type TextTone = "default" | "muted" | "subtle" | "accent" | "success" | "inverse";

const toneColors: Readonly<Record<TextTone, string>> = {
  default: tvColors.foreground,
  muted: tvColors["foreground-muted"],
  subtle: tvColors["foreground-subtle"],
  accent: tvColors["accent-text"],
  success: tvColors.success,
  inverse: tvColors["primary-foreground"],
};

type TvTextProps = {
  readonly role?: TypeRole;
  readonly tone?: TextTone;
  readonly numberOfLines?: number;
  readonly style?: StyleProp<TextStyle>;
  readonly children: ReactNode;
};

export function TvText({
  role = "body",
  tone = "default",
  numberOfLines,
  style,
  children,
}: TvTextProps) {
  const color = toneColors[tone];
  return (
    <Text numberOfLines={numberOfLines} style={[tvTypeScale[role], { color }, style]}>
      {children}
    </Text>
  );
}
