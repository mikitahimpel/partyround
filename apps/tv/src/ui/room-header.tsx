import { StyleSheet, View } from "react-native";

import type { Room, Round } from "../display/display-model.ts";
import { TV_ROUND_RADIUS, tvColors, tvSpace } from "../theme/index.ts";
import { TvText } from "./tv-text.tsx";

type RoomHeaderProps = {
  readonly room: Room;
  readonly round?: Round;
};

/** The join code stays on every in-room screen so late arrivals can still get in. */
export function RoomHeader({ room, round }: RoomHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.title}>
        <TvText role="title-2">{room.gameTitle}</TvText>
        {round && (
          <TvText role="title-2" tone="subtle">
            Round {round.number} of {round.total}
          </TvText>
        )}
      </View>
      <View style={styles.code}>
        <TvText role="callout" tone="muted">
          Join with code
        </TvText>
        <TvText role="title-2">{room.joinCode}</TvText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: tvSpace(8),
  },
  title: { flexDirection: "row", gap: tvSpace(4), alignItems: "baseline" },
  code: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(3),
    paddingHorizontal: tvSpace(5),
    paddingVertical: tvSpace(2),
    borderRadius: TV_ROUND_RADIUS,
    backgroundColor: tvColors.surface,
  },
});
