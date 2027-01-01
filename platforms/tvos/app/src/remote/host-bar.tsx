import { type HostControl, type HostRemote, preferredControlId } from "@partyround/client-display";
import { stageColors, StageText, useSpringTo } from "@partyround/tvos-ui";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { useTvLocale } from "../i18n/use-tv-copy.ts";
import { pressControl, useHostPress, useHostRemote, usePlayPause } from "./host-remote.tsx";

// The same capsule and lift as the Settings button, so every control on the TV reads as one.
const FOCUSED_SCALE = 1.08;
const RESTING_SCALE = 1;
const BUTTON_HEIGHT = 64;
// The secondary size read from the sofa (TV_SECONDARY_MIN_SIZE).
const LABEL_FONT_SIZE = 28;
const BAR_HEIGHT = 88;
const BUTTON_GAP = 24;

type ControlButtonProps = {
  readonly control: HostControl<unknown>;
  readonly preferred: boolean;
  readonly onPress: () => void;
};

function ControlButton({ control, preferred, onPress }: ControlButtonProps) {
  const locale = useTvLocale();
  const [focused, setFocused] = useState(false);
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const primary = control.emphasis === "primary" && control.waiting === null;
  const label = control.label[locale];
  return (
    <Pressable
      onPress={onPress}
      hasTVPreferredFocus={preferred}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={control.waiting?.[locale]}
    >
      <Animated.View
        style={[
          styles.capsule,
          primary && styles.primary,
          control.waiting !== null && styles.waiting,
          focused && styles.focused,
          lift,
        ]}
      >
        <Text
          style={[styles.label, primary && styles.labelPrimary, focused && styles.labelFocused]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

function Bar({ remote }: { readonly remote: HostRemote }) {
  const locale = useTvLocale();
  const press = useHostPress(remote);
  usePlayPause(remote, press);
  const { actions, note } = remote.controls;
  const preferred = preferredControlId(remote.controls);
  const waiting = actions.find((control) => control.waiting !== null)?.waiting ?? note;
  return (
    <View style={styles.bar}>
      {actions.map((control) => (
        <ControlButton
          key={control.id}
          control={control}
          preferred={control.id === preferred}
          onPress={pressControl(press, control)}
        />
      ))}
      {waiting === null ? null : (
        <StageText role="caption" color={stageColors.textMuted} style={styles.note}>
          {waiting[locale]}
        </StageText>
      )}
    </View>
  );
}

/**
 * The host's controls under the stage, on a TV linked to the room's host. Swipes move focus
 * along the row, a click presses, Play/Pause presses the primary control.
 */
export function HostBar() {
  const remote = useHostRemote();
  if (remote === null) return null;
  return <Bar remote={remote} />;
}

const styles = StyleSheet.create({
  bar: {
    height: BAR_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: BUTTON_GAP,
  },
  capsule: {
    height: BUTTON_HEIGHT,
    borderRadius: BUTTON_HEIGHT / 2,
    paddingHorizontal: 34,
    justifyContent: "center",
    backgroundColor: stageColors.pillDark,
    borderWidth: 2,
    borderColor: stageColors.cardBorder,
  },
  primary: { backgroundColor: stageColors.coral, borderColor: stageColors.coral },
  waiting: { opacity: 0.6 },
  focused: { backgroundColor: stageColors.text, borderColor: stageColors.text, opacity: 1 },
  label: { fontSize: LABEL_FONT_SIZE, fontWeight: "600", color: stageColors.textMuted },
  labelPrimary: { color: stageColors.text },
  labelFocused: { color: stageColors.ink },
  note: { flexShrink: 1 },
});
