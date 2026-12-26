import { Pressable, StyleSheet } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import {
  FOCUS_LIFT_SCALE,
  FOCUS_SHADOW_OFFSET_Y,
  FOCUS_SHADOW_OPACITY,
  FOCUS_SHADOW_RADIUS,
  focusSpring,
  tvColors,
  tvRadius,
  tvSpace,
  tvTypeScale,
} from "../theme/index.ts";

const UNFOCUSED = 0;
const FOCUSED = 1;
const FOCUS_RANGE = [UNFOCUSED, FOCUSED];

type FocusButtonProps = {
  readonly label: string;
  readonly onPress: () => void;
  readonly preferredFocus?: boolean;
};

/** A tvOS-style button: it lifts, brightens and casts a shadow while the remote focuses it. */
export function FocusButton({ label, onPress, preferredFocus = false }: FocusButtonProps) {
  const focus = useSharedValue(UNFOCUSED);

  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(focus.value, FOCUS_RANGE, [1, FOCUS_LIFT_SCALE]) }],
    shadowOpacity: focus.value * FOCUS_SHADOW_OPACITY,
    backgroundColor: interpolateColor(focus.value, FOCUS_RANGE, [
      tvColors["surface-overlay"],
      tvColors.primary,
    ]),
  }));

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(focus.value, FOCUS_RANGE, [
      tvColors.foreground,
      tvColors["primary-foreground"],
    ]),
  }));

  return (
    <Pressable
      hasTVPreferredFocus={preferredFocus}
      onPress={onPress}
      onFocus={() => {
        focus.value = withSpring(FOCUSED, focusSpring);
      }}
      onBlur={() => {
        focus.value = withSpring(UNFOCUSED, focusSpring);
      }}
    >
      <Animated.View style={[styles.button, liftStyle]}>
        <Animated.Text style={[tvTypeScale["title-3"], labelStyle]}>{label}</Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    paddingHorizontal: tvSpace(10),
    paddingVertical: tvSpace(4),
    borderRadius: tvRadius("xl"),
    shadowColor: "#000000",
    shadowRadius: FOCUS_SHADOW_RADIUS,
    shadowOffset: { width: 0, height: FOCUS_SHADOW_OFFSET_Y },
  },
});
