import { StyleSheet, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import type { Seat, Standing } from "../display/display-model.ts";
import { enterSpring, playerColor, tvColors, tvRadius, tvSpace } from "../theme/index.ts";
import { TvText } from "./tv-text.tsx";

const SWATCH_SIZE = 40;
const RANK_WIDTH = 64;

type StandingsListProps = {
  readonly standings: ReadonlyArray<Standing>;
  readonly seats: ReadonlyArray<Seat>;
  readonly showGains?: boolean;
};

const reorder = LinearTransition.springify()
  .dampingRatio(enterSpring.dampingRatio)
  .duration(enterSpring.duration);

export function StandingsList({ standings, seats, showGains = false }: StandingsListProps) {
  return (
    <View style={styles.list}>
      {standings.map((standing, index) => {
        const seat = seats.find((candidate) => candidate.playerId === standing.playerId);
        const color = playerColor(seats, standing.playerId);
        return (
          <Animated.View key={standing.playerId} layout={reorder} style={styles.row}>
            <TvText role="title-2" tone="subtle" style={styles.rank}>
              {index + 1}
            </TvText>
            <View style={[styles.swatch, { backgroundColor: color }]} />
            <TvText role="title-2" style={styles.name} numberOfLines={1}>
              {seat?.name ?? "Player"}
            </TvText>
            {showGains && standing.gained > 0 && (
              <TvText role="title-3" tone="success">
                +{standing.gained}
              </TvText>
            )}
            <TvText role="title-2" style={styles.score}>
              {standing.score}
            </TvText>
          </Animated.View>
        );
      })}
    </View>
  );
}

const SCORE_WIDTH = 160;

const styles = StyleSheet.create({
  list: { gap: tvSpace(2) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(4),
    paddingHorizontal: tvSpace(6),
    paddingVertical: tvSpace(3),
    borderRadius: tvRadius("xl"),
    backgroundColor: tvColors.surface,
  },
  rank: { width: RANK_WIDTH, fontVariant: ["tabular-nums"] },
  swatch: { width: SWATCH_SIZE, height: SWATCH_SIZE, borderRadius: SWATCH_SIZE / 2 },
  name: { flex: 1 },
  score: { width: SCORE_WIDTH, textAlign: "right", fontVariant: ["tabular-nums"] },
});
