import type { ConnectionState } from "@partyround/client-session";
import { tvSpace, TvText } from "@partyround/tv-ui";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import type { RoomCard } from "../display/tv-screen.ts";
import { ConnectionPill } from "./connection-pill.tsx";

type RoomHeaderProps = {
  readonly room: RoomCard;
  readonly connection: ConnectionState;
  readonly timer?: ReactNode;
};

export function RoomHeader({ room, connection, timer }: RoomHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.title}>
        <TvText role="title-2" tone="accent">
          {room.gameTitle}
        </TvText>
        <TvText role="title-2" numberOfLines={1} style={styles.name}>
          {room.name}
        </TvText>
      </View>
      {timer}
      <ConnectionPill connection={connection} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(6),
    marginBottom: tvSpace(5),
  },
  title: { flex: 1, flexDirection: "row", alignItems: "baseline", gap: tvSpace(5) },
  name: { flexShrink: 1 },
});
