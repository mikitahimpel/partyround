import { useAtom, useAtomSet } from "@effect/atom-react";
import {
  FocusButton,
  TV_ROUND_RADIUS,
  tvColors,
  tvSafeArea,
  tvSpace,
  TvText,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import { DisplayModeEvent } from "../display/display-mode.ts";
import { displayModeAtom } from "../state/display-atoms.ts";

/** The pairing screen's one focusable control, for a TV with no room to join yet. */
export function TryDemoButton() {
  const [mode, send] = useAtom(displayModeAtom);
  if (mode._tag === "Demo") {
    return null;
  }
  return <FocusButton label="Watch a demo" onPress={() => send(DisplayModeEvent.StartDemo())} />;
}

/** Shown at the top of every demo screen, so nobody mistakes the demo for a real room. */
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
    top: tvSafeArea.top,
    left: 0,
    right: 0,
    justifyContent: "center",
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
