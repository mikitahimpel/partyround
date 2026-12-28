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

const PUCK_BOX = { width: 620, height: 540 };
const COUNT_FONT_SIZE = 240;
// The count overlaps the puck's base, as the round timer's seconds do.
const COUNT_OVERLAP = -96;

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
        <Prop name="timer-puck" box={PUCK_BOX} />
        <StageText role="hero" style={styles.count}>
          {countdownLabel(secondsUntil(startsAt, now), locale)}
        </StageText>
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
    marginTop: COUNT_OVERLAP,
  },
});
