import { useAtom } from "@effect/atom-react";
import { materialShadow, stageColors, useSpringTo } from "@partyround/tvos-ui";
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { useTvCopy } from "../i18n/use-tv-copy.ts";
import { useRemoteTakesFocus } from "../remote/host-remote.tsx";
import { settingsOpenAtom } from "./settings-atoms.ts";

const FOCUSED_SCALE = 1.08;
const RESTING_SCALE = 1;
const BUTTON_HEIGHT = 64;
// The secondary size read from the sofa (TV_SECONDARY_MIN_SIZE).
const LABEL_FONT_SIZE = 28;

/**
 * The way into settings, at the end of every screen's top row. Focus starts here unless the
 * host's controls are on screen; a swipe up from them reaches it.
 */
export function SettingsButton() {
  const copy = useTvCopy();
  const [open, setOpen] = useAtom(settingsOpenAtom);
  const [focused, setFocused] = useState(false);
  const remoteTakesFocus = useRemoteTakesFocus();
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      onPress={() => setOpen(true)}
      // Out of reach while the panel is open; preferred again once it closes, so focus returns.
      focusable={!open}
      hasTVPreferredFocus={!open && !remoteTakesFocus}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={copy.settings.button}
    >
      <Animated.View style={[styles.capsule, focused && styles.focused, lift]}>
        <Text style={[styles.label, focused && styles.labelFocused]}>{copy.settings.button}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  capsule: {
    height: BUTTON_HEIGHT,
    borderRadius: BUTTON_HEIGHT / 2,
    paddingHorizontal: 30,
    justifyContent: "center",
    backgroundColor: stageColors.pillDark,
    boxShadow: materialShadow("surface"),
  },
  focused: { backgroundColor: stageColors.text, boxShadow: materialShadow("face") },
  label: { fontSize: LABEL_FONT_SIZE, fontWeight: "600", color: stageColors.textMuted },
  labelFocused: { color: stageColors.ink },
});
