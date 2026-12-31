import {
  countdownLabel,
  Mark,
  type MarkName,
  Prop,
  secondsUntil,
  stageColors,
  stageMarkSize,
  StageText,
} from "@partyround/tvos-ui";
import { StyleSheet, View } from "react-native";

import { useTvCopy, useTvLocale } from "../i18n/use-tv-copy.ts";

// The puck alone holds the stage, so it is large enough for the count printed on its dial.
const PUCK_BOX = { width: 780, height: 680 };
// As tall as the dial's face at this box (0.22 of the puck's height), so the count fills it.
const COUNT_FONT_SIZE = 140;
// "Go" in a longer language shrinks to stay inside the dial.
const COUNT_SHRINK = 0.4;

type CountdownStageProps = {
  readonly gameTitle: string;
  readonly mode: MarkName;
  readonly startsAt: number;
  readonly now: number;
};

export function CountdownStage({ gameTitle, mode, startsAt, now }: CountdownStageProps) {
  const copy = useTvCopy();
  const locale = useTvLocale();
  return (
    <View style={styles.stage}>
      <View style={styles.title}>
        <Mark name={mode} size={stageMarkSize.countdown} />
        <StageText role="title" color={stageColors.textMuted}>
          {copy.startsIn(gameTitle)}
        </StageText>
      </View>
      <View style={styles.puck}>
        <Prop name="timer-puck" box={PUCK_BOX}>
          <StageText
            role="hero"
            color={stageColors.ink}
            numberOfLines={1}
            shrinkTo={COUNT_SHRINK}
            style={styles.count}
          >
            {countdownLabel(secondsUntil(startsAt, now), locale)}
          </StageText>
        </Prop>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24 },
  title: { flexDirection: "row", alignItems: "center", gap: 20 },
  puck: { alignItems: "center" },
  count: {
    fontSize: COUNT_FONT_SIZE,
    lineHeight: COUNT_FONT_SIZE,
    fontWeight: "900",
    textAlign: "center",
  },
});
