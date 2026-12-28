import { StyleSheet, View } from "react-native";

import { secondsUntil } from "@partyround/display-model";
import { Prop } from "../props/prop.tsx";
import { stageColors } from "@partyround/display-model";
import { StageText } from "./stage-text.tsx";

// The last seconds turn coral so the room notices time running out.
const HURRY_SECONDS = 5;
const SECONDS_FONT_SIZE = 72;
// The seconds sit on the puck's front rim, overlapping its shadow, as in the mockup.
const SECONDS_OVERLAP = 0.18;

type TimerPuckProps = {
  readonly endsAt: number;
  readonly now: number;
  readonly size: number;
};

/** The round's clock: the timer puck prop with the seconds left printed under it. */
export function TimerPuck({ endsAt, now, size }: TimerPuckProps) {
  const seconds = secondsUntil(endsAt, now);
  const color = seconds <= HURRY_SECONDS ? stageColors.coral : stageColors.text;
  return (
    <View style={styles.puck}>
      <Prop name="timer-puck" box={{ width: size, height: size }} />
      <StageText
        role="hero"
        color={color}
        style={[styles.seconds, { marginTop: -size * SECONDS_OVERLAP }]}
      >
        {seconds}
      </StageText>
    </View>
  );
}

const styles = StyleSheet.create({
  puck: { alignItems: "center" },
  seconds: {
    fontSize: SECONDS_FONT_SIZE,
    lineHeight: SECONDS_FONT_SIZE,
    fontWeight: "900",
    letterSpacing: 0,
  },
});
