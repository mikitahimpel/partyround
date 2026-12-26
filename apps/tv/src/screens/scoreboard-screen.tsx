import { StyleSheet, View } from "react-native";

import type { Round, Session, Standing } from "../display/display-model.ts";
import { tvSpace } from "../theme/index.ts";
import { RoomHeader } from "../ui/room-header.tsx";
import { ScreenFrame } from "../ui/screen-frame.tsx";
import { StandingsList } from "../ui/standings-list.tsx";
import { TvText } from "../ui/tv-text.tsx";

const SCOREBOARD_WIDTH = 1200;

type ScoreboardScreenProps = {
  readonly session: Session;
  readonly round: Round;
  readonly standings: ReadonlyArray<Standing>;
};

export function ScoreboardScreen({ session, round, standings }: ScoreboardScreenProps) {
  return (
    <ScreenFrame header={<RoomHeader room={session.room} round={round} />}>
      <View style={styles.center}>
        <TvText role="display">Scores after round {round.number}</TvText>
        <StandingsList standings={standings} seats={session.seats} showGains />
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    width: SCOREBOARD_WIDTH,
    alignSelf: "center",
    justifyContent: "center",
    gap: tvSpace(8),
  },
});
