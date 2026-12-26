import {
  type BoardRow,
  celebrateSpring,
  type PodiumPlace,
  podiumPlaces,
  SeatDisc,
  tvColors,
  tvRadius,
  tvSpace,
  TvText,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

// Second place stands left of the winner and third right, as on a real podium.
const PODIUM_ORDER = [1, 0, 2] as const;
const STEP_HEIGHTS: Record<number, number> = { 1: 300, 2: 220, 3: 160 };
const STEP_WIDTH = 320;
// A shared place widens for each extra player, up to the width of two steps.
const TIED_EXTRA_WIDTH = 110;
const STEP_MAX_WIDTH = 640;
const DISC_SIZE = 110;
const TIED_DISC_SIZE = 72;
// Each step rises after the one before it, lowest place first, so the winner lands last.
const RISE_STAGGER_MS = 220;

function riseFor(rank: number) {
  const delay = (PODIUM_ORDER.length - rank) * RISE_STAGGER_MS;
  return FadeInUp.springify()
    .dampingRatio(celebrateSpring.dampingRatio)
    .duration(celebrateSpring.duration)
    .delay(Math.max(delay, 0));
}

const widthOf = (place: PodiumPlace) =>
  Math.min(STEP_WIDTH + (place.standings.length - 1) * TIED_EXTRA_WIDTH, STEP_MAX_WIDTH);

const namesOf = (rows: ReadonlyArray<BoardRow>) => rows.map((row) => row.name).join(" · ");

function pointsLabel(place: PodiumPlace) {
  const points = place.standings[0]?.points ?? 0;
  const unit = points === 1 ? "point" : "points";
  return place.standings.length > 1 ? `${points} ${unit} each` : `${points} ${unit}`;
}

function Discs({ rows }: { readonly rows: ReadonlyArray<BoardRow> }) {
  const size = rows.length > 1 ? TIED_DISC_SIZE : DISC_SIZE;
  return (
    <View style={styles.discs}>
      {rows.map((row) => (
        <SeatDisc key={row.id} color={row.color} size={size} />
      ))}
    </View>
  );
}

function PodiumStep({ place }: { readonly place: PodiumPlace }) {
  const isWinner = place.rank === 1;
  return (
    <Animated.View
      entering={riseFor(place.rank)}
      style={[styles.column, { width: widthOf(place) }]}
    >
      <Discs rows={place.standings} />
      <TvText role="title-1" numberOfLines={2} style={styles.names}>
        {namesOf(place.standings)}
      </TvText>
      <TvText role="title-3" tone="muted">
        {pointsLabel(place)}
      </TvText>
      <View style={[styles.step, { height: STEP_HEIGHTS[place.rank] }, isWinner && styles.winner]}>
        <TvText role="display" tone={isWinner ? "inverse" : "default"}>
          {place.rank}
        </TvText>
      </View>
    </Animated.View>
  );
}

/** The final standings: the top three places on a podium, tied players sharing a step. */
export function PodiumStage({ rows }: { readonly rows: ReadonlyArray<BoardRow> }) {
  const places = podiumPlaces(rows);
  return (
    <View style={styles.stage}>
      <TvText role="display">Final standings</TvText>
      <View style={styles.podium}>
        {PODIUM_ORDER.map((index) => {
          const place = places[index];
          return place === undefined ? null : <PodiumStep key={place.rank} place={place} />;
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
  column: { alignItems: "center", gap: tvSpace(2) },
  discs: { flexDirection: "row", gap: tvSpace(2) },
  names: { textAlign: "center" },
  step: {
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    marginTop: tvSpace(3),
    borderTopLeftRadius: tvRadius("2xl"),
    borderTopRightRadius: tvRadius("2xl"),
    backgroundColor: tvColors["surface-raised"],
  },
  winner: { backgroundColor: tvColors.primary },
});
