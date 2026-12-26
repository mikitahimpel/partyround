import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

import type { Session, Standing } from "../display/display-model.ts";
import { celebrateSpring, playerColor, tvColors, tvRadius, tvSpace } from "../theme/index.ts";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { StandingsList } from "../ui/standings-list.tsx";
import { TvText } from "../ui/tv-text.tsx";

const PODIUM_PLACES = 3;
// Second place stands left of the winner and third right, as on a real podium.
const PODIUM_ORDER = [1, 0, 2] as const;
const STEP_HEIGHTS = [340, 250, 180] as const;
const STEP_WIDTH = 360;
const DISC_SIZE = 120;
// Each step rises after the one before it, slowest place first, so the winner lands last.
const RISE_STAGGER_MS = 220;

type Seats = Session["seats"];

function riseFor(place: number) {
  const delay = (PODIUM_PLACES - 1 - place) * RISE_STAGGER_MS;
  return FadeInUp.springify()
    .dampingRatio(celebrateSpring.dampingRatio)
    .duration(celebrateSpring.duration)
    .delay(delay);
}

function PodiumStep({
  standing,
  place,
  seats,
}: {
  readonly standing: Standing;
  readonly place: number;
  readonly seats: Seats;
}) {
  const name = seats.find((seat) => seat.playerId === standing.playerId)?.name ?? "Player";
  const height = STEP_HEIGHTS[place] ?? STEP_HEIGHTS[PODIUM_PLACES - 1];
  return (
    <Animated.View entering={riseFor(place)} style={styles.column}>
      <View style={[styles.disc, { backgroundColor: playerColor(seats, standing.playerId) }]} />
      <TvText role="title-1" numberOfLines={1}>
        {name}
      </TvText>
      <TvText role="title-3" tone="muted">
        {standing.score}
      </TvText>
      <View style={[styles.step, { height }, place === 0 && styles.winnerStep]}>
        <TvText role="display" tone={place === 0 ? "inverse" : "default"}>
          {place + 1}
        </TvText>
      </View>
    </Animated.View>
  );
}

export function PodiumScreen({
  session,
  standings,
}: {
  readonly session: Session;
  readonly standings: ReadonlyArray<Standing>;
}) {
  const top = standings.slice(0, PODIUM_PLACES);
  const rest = standings.slice(PODIUM_PLACES);
  return (
    <ScreenFrame>
      <TvText role="title-2" tone="muted">
        {session.room.gameTitle} · final standings
      </TvText>
      <View style={styles.podium}>
        {PODIUM_ORDER.map((place) => {
          const standing = top[place];
          return standing === undefined ? null : (
            <PodiumStep
              key={standing.playerId}
              standing={standing}
              place={place}
              seats={session.seats}
            />
          );
        })}
      </View>
      <View style={styles.rest}>
        <StandingsList standings={rest} seats={session.seats} />
      </View>
    </ScreenFrame>
  );
}

const REST_WIDTH = 1000;

const styles = StyleSheet.create({
  podium: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: tvSpace(6),
  },
  column: { width: STEP_WIDTH, alignItems: "center", gap: tvSpace(2) },
  disc: { width: DISC_SIZE, height: DISC_SIZE, borderRadius: DISC_SIZE / 2 },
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
  rest: { width: REST_WIDTH, alignSelf: "center", marginTop: tvSpace(6) },
});
