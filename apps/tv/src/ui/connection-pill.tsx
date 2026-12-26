import { ConnectionState } from "@partyround/client-session";
import { TV_ROUND_RADIUS, tvColors, tvSpace, TvText, type TextTone } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

const DOT_SIZE = 18;

type PillLook = { readonly label: string; readonly tone: TextTone; readonly dot: string };

const connecting: PillLook = {
  label: "Connecting",
  tone: "muted",
  dot: tvColors["foreground-subtle"],
};
const live: PillLook = { label: "Live", tone: "success", dot: tvColors.success };
const reconnecting: PillLook = { label: "Reconnecting", tone: "default", dot: tvColors.warning };
const offline: PillLook = { label: "Offline", tone: "default", dot: tvColors.danger };

export const connectionLook = ConnectionState.$match({
  Idle: () => connecting,
  Connecting: () => connecting,
  Open: () => live,
  Reconnecting: () => reconnecting,
  Closed: () => offline,
});

export function ConnectionPill({ connection }: { readonly connection: ConnectionState }) {
  const look = connectionLook(connection);
  return (
    <View style={styles.pill}>
      <View style={[styles.dot, { backgroundColor: look.dot }]} />
      <TvText role="title-3" tone={look.tone}>
        {look.label}
      </TvText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(3),
    paddingHorizontal: tvSpace(5),
    paddingVertical: tvSpace(2),
    borderRadius: TV_ROUND_RADIUS,
    backgroundColor: tvColors.surface,
  },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
});
