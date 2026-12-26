import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, withTiming } from "react-native-reanimated";

import type { Round } from "../display/display-model.ts";
import { countdown } from "../state/countdown.ts";
import { nowAtom } from "../state/display-atoms.ts";
import { TV_ROUND_RADIUS, tvColors, tvSpace } from "../theme/index.ts";
import { TvText } from "./tv-text.tsx";

const BAR_HEIGHT = 16;
const BAR_GLIDE_MS = 250;
// The last seconds turn the bar and number to the accent so the room feels the deadline.
const URGENT_SECONDS = 5;

export function CountdownBar({ round }: { readonly round: Round }) {
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => round.startedAt);
  const { remainingSeconds, fractionLeft } = countdown(round.startedAt, round.endsAt, now);
  const urgent = remainingSeconds <= URGENT_SECONDS;
  const fill = urgent ? tvColors.accent : tvColors.primary;

  const fillStyle = useAnimatedStyle(() => ({
    width: withTiming(`${fractionLeft * 100}%`, {
      duration: BAR_GLIDE_MS,
      easing: Easing.linear,
    }),
  }));

  return (
    <View style={styles.row}>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: fill }, fillStyle]} />
      </View>
      <TvText role="title-1" tone={urgent ? "accent" : "default"} style={styles.seconds}>
        {remainingSeconds}
      </TvText>
    </View>
  );
}

const SECONDS_WIDTH = 96;

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: tvSpace(6) },
  track: {
    flex: 1,
    height: BAR_HEIGHT,
    borderRadius: TV_ROUND_RADIUS,
    backgroundColor: tvColors.fill,
    overflow: "hidden",
  },
  fill: { height: BAR_HEIGHT, borderRadius: TV_ROUND_RADIUS },
  seconds: { width: SECONDS_WIDTH, textAlign: "right", fontVariant: ["tabular-nums"] },
});
