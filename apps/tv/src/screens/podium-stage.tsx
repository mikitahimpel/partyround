import {
  type BoardRow,
  celebrateSpring,
  SeatDisc,
  tvColors,
  tvRadius,
  tvSpace,
  TvText,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

const PODIUM_PLACES = 3;
// Second place stands left of the winner and third right, as on a real podium.
const PODIUM_ORDER = [1, 0, 2] as const;
const STEP_HEIGHTS = [300, 220, 160] as const;
const STEP_WIDTH = 320;
const DISC_SIZE = 110;
// Each step rises after the one before it, slowest place first, so the winner lands last.
const RISE_STAGGER_MS = 220;

function riseFor(place: number) {
  const delay = (PODIUM_PLACES - 1 - place) * RISE_STAGGER_MS;
  return FadeInUp.springify()
    .dampingRatio(celebrateSpring.dampingRatio)
    .duration(celebrateSpring.duration)
    .delay(delay);
}

function PodiumStep({ row, place }: { readonly row: BoardRow; readonly place: number }) {
  const height = STEP_HEIGHTS[place] ?? STEP_HEIGHTS[PODIUM_PLACES - 1];
  return (
    <Animated.View entering={riseFor(place)} style={styles.column}>
      <SeatDisc color={row.color} size={DISC_SIZE} />
      <TvText role="title-1" numberOfLines={1}>
        {row.name}
      </TvText>
      <TvText role="title-3" tone="muted">
        {row.points ?? 0} points
      </TvText>
      <View style={[styles.step, { height }, place === 0 && styles.winnerStep]}>
        <TvText role="display" tone={place === 0 ? "inverse" : "default"}>
          {place + 1}
        </TvText>
      </View>
    </Animated.View>
  );
}

/** The final standings: the top three on a podium, ranked by the game's own board. */
export function PodiumStage({ rows }: { readonly rows: ReadonlyArray<BoardRow> }) {
  const top = rows.slice(0, PODIUM_PLACES);
  return (
    <View style={styles.stage}>
      <TvText role="display">Final standings</TvText>
      <View style={styles.podium}>
        {PODIUM_ORDER.map((place) => {
          const row = top[place];
          return row === undefined ? null : <PodiumStep key={row.id} row={row} place={place} />;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: tvSpace(6) },
  podium: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: tvSpace(6),
  },
  column: { width: STEP_WIDTH, alignItems: "center", gap: tvSpace(2) },
  step: {
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    marginTop: tvSpace(3),
    borderTopLeftRadius: tvRadius("2xl"),
    borderTopRightRadius: tvRadius("2xl"),
    backgroundColor: tvColors["surface-raised"],
  },
  winnerStep: { backgroundColor: tvColors.primary },
});
