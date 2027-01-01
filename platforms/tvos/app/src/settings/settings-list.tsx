import {
  Eyebrow,
  Material,
  materialShadow,
  nativeTokens,
  stageColors,
  StageText,
  useSpringTo,
} from "@partyround/tvos-ui";
import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

// Focus lifts a row toward the room, as it does the header's Settings capsule.
const FOCUSED_SCALE = 1.04;
const RESTING_SCALE = 1;
const ROW_HEIGHT = 88;
// A row sits the card's padding in from its edge, so the card's corner stays concentric.
const CARD_PADDING = 10;

type SettingsRowProps = {
  readonly label: string;
  readonly value?: string;
  /** A checkmark at the end: the chosen entry of a list of choices. */
  readonly checked?: boolean;
  /** Opens a page of its own, so the row ends in a chevron. */
  readonly opensPage?: boolean;
  readonly destructive?: boolean;
  readonly preferredFocus?: boolean;
  readonly onPress?: () => void;
};

const trailingOf = ({ value, checked, opensPage }: SettingsRowProps): string => {
  const parts = [value, checked === true ? "✓" : undefined, opensPage === true ? "›" : undefined];
  return parts.filter((part) => part !== undefined).join("  ");
};

const labelColorOf = (focused: boolean, destructive: boolean): string => {
  if (focused) return stageColors.ink;
  return destructive ? stageColors.danger : stageColors.text;
};

/**
 * One line of a settings card. At rest it is text on the card; focused, it becomes the cream
 * face every focused control on the TV is, lifted with the face's shadow.
 */
export function SettingsRow(props: SettingsRowProps) {
  const [focused, setFocused] = useState(false);
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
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
        <StageText
          role="lead"
          color={labelColorOf(focused, props.destructive === true)}
          numberOfLines={1}
          style={styles.label}
        >
          {props.label}
        </StageText>
        <StageText role="lead" color={focused ? stageColors.ink : stageColors.textMuted}>
          {trailingOf(props)}
        </StageText>
      </Animated.View>
    </Pressable>
  );
}

type SettingsSectionProps = {
  readonly title?: string;
  readonly footer?: string;
  readonly children: ReactNode;
};

/** Rows that belong together on one card, under an eyebrow and over an optional note. */
export function SettingsSection({ title, footer, children }: SettingsSectionProps) {
  return (
    <View style={styles.section}>
      {title === undefined ? null : (
        <View style={styles.heading}>
          <Eyebrow label={title} dot={stageColors.textFaint} />
        </View>
      )}
      <Material
        name="surface"
        radius={nativeTokens.radius.surface}
        fill={stageColors.cardRaised}
        contentStyle={styles.card}
      >
        {children}
      </Material>
      {footer === undefined ? null : (
        <StageText role="body" color={stageColors.textMuted} style={styles.footer}>
          {footer}
        </StageText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 14 },
  heading: { paddingHorizontal: CARD_PADDING + 18 },
  // No overflow clip on the rows' lift: the focused row may grow past the card's edge.
  card: { padding: CARD_PADDING, gap: 4, overflow: "visible" },
  row: {
    height: ROW_HEIGHT,
    borderRadius: nativeTokens.radius.surface - CARD_PADDING,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
  },
  rowFocused: { backgroundColor: stageColors.cream, boxShadow: materialShadow("face") },
  label: { flex: 1 },
  footer: { paddingHorizontal: CARD_PADDING + 18 },
});
