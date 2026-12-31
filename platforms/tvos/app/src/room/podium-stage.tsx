import {
  type BoardRow,
  celebrateEnter,
  Prop,
  rankedRows,
  type RankedRow,
  stageColors,
  StageText,
  StandingPill,
  winnerDetail,
  winnerHeadline,
} from "@partyround/tvos-ui";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { splitStandings } from "@partyround/client-display";
import { useTvLocale } from "../i18n/use-tv-copy.ts";

const COLUMN_WIDTH = 380;
const PODIUM_BOX = { width: 620, height: 560 };
// The headline and the podium stand together in the middle of the stage, clear of the header.
const SCENE_GAP = 40;
// Pills land one after another, the winners' side last, so the headline's names arrive on cue.
const LAND_STAGGER_MS = 120;
const WINNERS_DELAY_MS = 500;

function Column({ rows, delayMs }: { readonly rows: ReadonlyArray<RankedRow>; delayMs: number }) {
  return (
    <View style={styles.column}>
      {rows.map((row, index) => (
        <Animated.View key={row.id} entering={celebrateEnter(delayMs + index * LAND_STAGGER_MS)}>
          <StandingPill row={row} />
        </Animated.View>
      ))}
    </View>
  );
}

/** The final standings: winners left of the podium prop, the rest of the table right of it. */
export function PodiumStage({ rows }: { readonly rows: ReadonlyArray<BoardRow> }) {
  const locale = useTvLocale();
  const ranked = rankedRows(rows);
  const { winners, others } = splitStandings(ranked);
  return (
    <View style={styles.stage}>
      <View style={styles.heading}>
        <StageText role="hero" numberOfLines={1} shrinkTo={0.6} style={styles.centered}>
          {winnerHeadline(ranked, locale)}
        </StageText>
        <StageText role="lead" color={stageColors.textMuted}>
          {winnerDetail(ranked, locale)}
        </StageText>
      </View>
      <View style={styles.podium}>
        <Column rows={winners} delayMs={WINNERS_DELAY_MS} />
        <Prop name="quiz-podium-stage-cutout" box={PODIUM_BOX} />
        <Column rows={others} delayMs={0} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: "center", justifyContent: "center", gap: SCENE_GAP },
  heading: { alignItems: "center", gap: 10 },
  centered: { textAlign: "center" },
  podium: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 40,
  },
  column: { width: COLUMN_WIDTH, gap: 16 },
});
