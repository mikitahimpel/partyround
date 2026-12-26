import { type Board, QrCode, tvColors, tvRadius, tvSpace, TvText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import type { RoomCard } from "../display/tv-screen.ts";
import { BoardList } from "./board-list.tsx";

const RAIL_WIDTH = 480;
const QR_SIZE = 132;
const CODE_TRACKING = 6;

/** The join code stays on every in-room screen so late arrivals can still get in. */
function JoinCard({ room }: { readonly room: RoomCard }) {
  return (
    <View style={styles.join}>
      <View style={styles.joinCopy}>
        <TvText role="callout" tone="muted" numberOfLines={1}>
          Join with code
        </TvText>
        <TvText role="title-1" numberOfLines={1} style={styles.code}>
          {room.code}
        </TvText>
      </View>
      <QrCode value={room.joinUrl} size={QR_SIZE} />
    </View>
  );
}

export function SideRail({ room, board }: { readonly room: RoomCard; readonly board: Board }) {
  return (
    <View style={styles.rail}>
      <JoinCard room={room} />
      <BoardList board={board} />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { width: RAIL_WIDTH, gap: tvSpace(4) },
  join: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(4),
    padding: tvSpace(5),
    borderRadius: tvRadius("2xl"),
    backgroundColor: tvColors.surface,
  },
  joinCopy: { flex: 1, gap: tvSpace(1) },
  code: { letterSpacing: CODE_TRACKING },
});
