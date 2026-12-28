import { stageColors, useSpringTo } from "@partyround/tvos-ui";
import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

// tvOS lifts the focused row a little towards the viewer, as its own Settings lists do.
const FOCUSED_SCALE = 1.04;
const RESTING_SCALE = 1;
// tvOS list text: large enough to read from the sofa, the system's body size.
const ROW_FONT_SIZE = 34;
const ROW_HEIGHT = 88;
const ROW_RADIUS = 18;
const FOOTER_FONT_SIZE = 26;
const SECTION_FONT_SIZE = 26;

type SettingsRowProps = {
  readonly label: string;
  readonly value?: string;
  /** A checkmark at the end: the chosen entry of a list of choices. */
  readonly checked?: boolean;
  /** Opens a list of choices, so the row ends in a chevron. */
  readonly opensPage?: boolean;
  readonly destructive?: boolean;
  readonly preferredFocus?: boolean;
  readonly onPress?: () => void;
};

const trailingOf = ({ value, checked, opensPage }: SettingsRowProps): string => {
  const parts = [value, checked === true ? "✓" : undefined, opensPage === true ? "›" : undefined];
  return parts.filter((part) => part !== undefined).join("  ");
};

/** One row of a settings list; focus lifts it and turns it light, like the system's. */
export function SettingsRow(props: SettingsRowProps) {
  const [focused, setFocused] = useState(false);
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ink = focused ? stageColors.ink : stageColors.text;
  const labelColor = props.destructive === true && !focused ? stageColors.danger : ink;
  return (
    <Pressable
      onPress={props.onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      hasTVPreferredFocus={props.preferredFocus}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityValue={props.value === undefined ? undefined : { text: props.value }}
      accessibilityState={{ checked: props.checked }}
    >
      <Animated.View style={[styles.row, focused && styles.rowFocused, lift]}>
        <Text style={[styles.rowText, { color: labelColor }]} numberOfLines={1}>
          {props.label}
        </Text>
        <Text
          style={[
            styles.rowText,
            styles.trailing,
            { color: focused ? ink : stageColors.textMuted },
          ]}
        >
          {trailingOf(props)}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

type SettingsSectionProps = {
  readonly title?: string;
  readonly footer?: string;
  readonly children: ReactNode;
};

/** Rows that belong together, under an optional heading and over an optional note. */
export function SettingsSection({ title, footer, children }: SettingsSectionProps) {
  return (
    <View style={styles.section}>
      {title === undefined ? null : <Text style={styles.sectionTitle}>{title}</Text>}
      <View style={styles.rows}>{children}</View>
      {footer === undefined ? null : <Text style={styles.footer}>{footer}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  sectionTitle: {
    fontSize: SECTION_FONT_SIZE,
    fontWeight: "600",
    color: stageColors.textMuted,
    paddingHorizontal: 28,
  },
  rows: { gap: 8 },
  row: {
    height: ROW_HEIGHT,
    borderRadius: ROW_RADIUS,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
    backgroundColor: stageColors.pillDark,
  },
  rowFocused: { backgroundColor: stageColors.text },
  rowText: { fontSize: ROW_FONT_SIZE, fontWeight: "500" },
  trailing: { marginLeft: "auto" },
  footer: {
    fontSize: FOOTER_FONT_SIZE,
    color: stageColors.textMuted,
    paddingHorizontal: 28,
    lineHeight: FOOTER_FONT_SIZE * 1.35,
  },
});
