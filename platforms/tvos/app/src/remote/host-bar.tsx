import { useAtomValue } from "@effect/atom-react";
import {
  type HostControl,
  type HostPress,
  type HostRemote,
  isHeld,
  nowAtom,
  preferredControlId,
  skipPressOf,
} from "@partyround/client-display";
import { AsyncResult } from "effect/reactivity";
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
// The countdown ring at the capsule's leading edge while the moment is held.
const RING_SIZE = 40;
const RING_WIDTH = 3;
const RING_GAP = 14;
const RING_FONT_SIZE = 18;
const MS_PER_SECOND = 1000;

type ControlButtonProps = {
  readonly control: HostControl<unknown>;
  readonly preferred: boolean;
  readonly onPress: () => void;
  /** A long press on the remote's click while the control is held: its early step. */
  readonly onSkip: (() => void) | null;
};

// The seconds the host still waits, in a ring at the capsule's leading edge.
type HoldRingProps = { readonly until: number; readonly now: number; readonly focused: boolean };

function HoldRing({ until, now, focused }: HoldRingProps) {
  const seconds = Math.max(0, Math.ceil((until - now) / MS_PER_SECOND));
  const color = focused ? stageColors.ink : stageColors.text;
  return (
    <View style={[styles.ring, { borderColor: color }]}>
      <Text style={[styles.ringSeconds, { color }]}>{seconds}</Text>
    </View>
  );
}

function ControlButton({ control, preferred, onPress, onSkip }: ControlButtonProps) {
  const locale = useTvLocale();
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const held = isHeld(control, now);
  const [focused, setFocused] = useState(false);
  const scale = useSpringTo(focused ? FOCUSED_SCALE : RESTING_SCALE);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const primary = control.emphasis === "primary" && control.waiting === null;
  const label = control.label[locale];
  return (
    <Pressable
      onPress={held ? undefined : onPress}
      onLongPress={held && onSkip !== null ? onSkip : undefined}
      hasTVPreferredFocus={preferred}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={held ? HOLD_HINT[locale] : control.waiting?.[locale]}
    >
      <Animated.View
        style={[
          styles.capsule,
          primary && styles.primary,
          (control.waiting !== null || held) && styles.waiting,
          focused && styles.focused,
          lift,
        ]}
      >
        {held && control.hold !== null ? (
          <HoldRing until={control.hold.until} now={now} focused={focused} />
        ) : null}
        <Text
          style={[styles.label, primary && styles.labelPrimary, focused && styles.labelFocused]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const HOLD_HINT = {
  en: "Players are still reading. Hold the click to go on now.",
  ru: "Игроки ещё читают. Удержи нажатие, чтобы перейти сразу.",
};

const skipOf = (press: (press: HostPress) => void, control: HostControl<unknown>) => {
  const skip = skipPressOf(control);
  return skip === null ? null : () => press(skip);
};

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
          onSkip={skipOf(press, control)}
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
    flexDirection: "row",
    alignItems: "center",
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
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: RING_WIDTH,
    marginRight: RING_GAP,
    alignItems: "center",
    justifyContent: "center",
  },
  ringSeconds: { fontSize: RING_FONT_SIZE, fontWeight: "600" },
});
