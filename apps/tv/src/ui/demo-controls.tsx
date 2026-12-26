import { useAtomSet } from "@effect/atom-react";
import { FocusButton, TV_ROUND_RADIUS, tvColors, tvSpace, TvText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import { DisplayModeEvent } from "../display/display-mode.ts";
import { displayModeAtom } from "../state/display-atoms.ts";

/** The pairing screen's one focusable control, for a TV with no room to join yet. */
export function TryDemoButton() {
  const send = useAtomSet(displayModeAtom);
  return <FocusButton label="Watch a demo" onPress={() => send(DisplayModeEvent.StartDemo())} />;
}

/** Shown over every demo screen, so nobody mistakes the demo for a real room. */
export function DemoBar() {
  const send = useAtomSet(displayModeAtom);
  return (
    <View style={styles.bar}>
      <View style={styles.badge}>
        <TvText role="title-3" tone="inverse">
          Demo
        </TvText>
      </View>
      <FocusButton
        label="Pair a TV"
        onPress={() => send(DisplayModeEvent.ExitDemo())}
        preferredFocus
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    right: tvSpace(20),
    bottom: tvSpace(14),
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(4),
  },
  badge: {
    paddingHorizontal: tvSpace(5),
    paddingVertical: tvSpace(2),
    borderRadius: TV_ROUND_RADIUS,
    backgroundColor: tvColors.accent,
  },
});
