import { PODIUM_LAST_RANK } from "@partyround/game-sdk";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";

import type { RankedRow } from "@partyround/display-model";
import { stageColors, totalPoints } from "@partyround/display-model";
import { AccentDot, FacePill, inkOn, type PillFace } from "./face-pill.tsx";
import { reorder } from "./motion.ts";
import { StageText } from "./stage-text.tsx";

const DEFAULT_PILL_HEIGHT = 96;
const RANK_WIDTH = 40;
const OTHER_RANK_OPACITY = 0.6;

const faceOf = (row: RankedRow): PillFace => (row.rank <= PODIUM_LAST_RANK ? "cream" : "dark");

/** One player's place: rank, their colour, name and score on a pill. */
export function StandingPill({
  row,
  height = DEFAULT_PILL_HEIGHT,
}: {
  readonly row: RankedRow;
  readonly height?: number;
}) {
  const face = faceOf(row);
  const ink = inkOn(face);
  const isWinner = row.rank === 1;
  return (
    <Animated.View layout={reorder}>
      <FacePill face={face} radius={height / 2} style={[styles.pill, { height }]}>
        <StageText
          role="label"
          color={isWinner ? stageColors.gold : ink}
          style={[styles.rank, !isWinner && styles.otherRank]}
        >
          {row.rank}
        </StageText>
        <AccentDot color={row.color} />
        <StageText role="label" color={ink} numberOfLines={1} style={styles.name}>
          {row.name}
        </StageText>
        <StageText role="label" color={ink} style={styles.score}>
          {totalPoints(row.score)}
        </StageText>
      </FacePill>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    paddingHorizontal: 28,
  },
  rank: { width: RANK_WIDTH, fontWeight: "900" },
  otherRank: { opacity: OTHER_RANK_OPACITY },
  name: { flex: 1 },
  score: { fontWeight: "900" },
});
