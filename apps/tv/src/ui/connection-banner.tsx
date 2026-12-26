import { ConnectionState } from "@partyround/client-session";
import { tvColors, tvRadius, tvSpace, TvText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

const bannerText = (connection: ConnectionState): string | null =>
  ConnectionState.$match(connection, {
    Idle: () => null,
    Connecting: () => null,
    Open: () => null,
    Reconnecting: () => "Lost the room for a moment. Reconnecting…",
    Closed: () => "Lost the room. Check the network, then reopen PartyRound.",
  });

/** The last view stays on screen while the socket is down; this says it may be stale. */
export function ConnectionBanner({ connection }: { readonly connection: ConnectionState }) {
  const text = bannerText(connection);
  if (text === null) {
    return null;
  }
  return (
    <View style={styles.banner}>
      <TvText role="title-3">{text}</TvText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingHorizontal: tvSpace(6),
    paddingVertical: tvSpace(4),
    marginBottom: tvSpace(6),
    borderRadius: tvRadius("xl"),
    backgroundColor: tvColors["warning-soft"],
  },
});
