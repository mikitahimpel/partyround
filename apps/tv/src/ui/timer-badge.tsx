import {
  clockLabel,
  secondsUntil,
  TV_ROUND_RADIUS,
  tvColors,
  tvSpace,
  TvText,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

// The last seconds turn the badge to the accent so the room notices time running out.
const HURRY_SECONDS = 5;

type TimerBadgeProps = {
  readonly endsAt: number;
  readonly now: number;
};

export function TimerBadge({ endsAt, now }: TimerBadgeProps) {
  const seconds = secondsUntil(endsAt, now);
  const hurry = seconds <= HURRY_SECONDS;
  return (
    <View style={[styles.badge, hurry && styles.hurry]}>
      <TvText role="title-1" tone={hurry ? "inverse" : "default"} style={styles.digits}>
        {clockLabel(seconds)}
      </TvText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: tvSpace(6),
    paddingVertical: tvSpace(1),
    borderRadius: TV_ROUND_RADIUS,
    backgroundColor: tvColors.surface,
  },
  hurry: { backgroundColor: tvColors.accent },
  digits: { fontVariant: ["tabular-nums"] },
});
