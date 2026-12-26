import { secondsUntil, TV_HERO_FONT_SIZE, tvSpace, TvText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

// The count is the one thing on screen, so it can be bigger than the join code.
const COUNT_FONT_SIZE = TV_HERO_FONT_SIZE * 2;

type StartingStageProps = {
  readonly gameTitle: string;
  readonly startsAt: number;
  readonly now: number;
};

export function StartingStage({ gameTitle, startsAt, now }: StartingStageProps) {
  return (
    <View style={styles.stage}>
      <TvText role="title-1" tone="muted">
        {gameTitle} starts in
      </TvText>
      <TvText role="display" style={styles.count}>
        {secondsUntil(startsAt, now)}
      </TvText>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: "center", justifyContent: "center", gap: tvSpace(4) },
  count: { fontSize: COUNT_FONT_SIZE, lineHeight: COUNT_FONT_SIZE, fontVariant: ["tabular-nums"] },
});
