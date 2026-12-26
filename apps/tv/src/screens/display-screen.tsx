import { useAtomSubscribe, useAtomValue } from "@effect/atom-react";
import { displayPairingAtom, type PairingState } from "@partyround/client-session";
import { View, StyleSheet } from "react-native";

import { demoScreenAtom } from "../display/demo/demo-display.ts";
import { DisplayMode } from "../display/display-mode.ts";
import { keepDisplay } from "../display/display-storage.ts";
import { liveScreenAtom } from "../display/live-display.ts";
import { settingsStore } from "../display/settings-store.ts";
import { displayModeAtom } from "../state/display-atoms.ts";
import { DemoBar } from "../ui/demo-controls.tsx";
import { renderScreen } from "./tv-screen-view.tsx";

const keepPairing = (pairing: PairingState) => keepDisplay(settingsStore, pairing);

function LiveDisplay() {
  useAtomSubscribe(displayPairingAtom, keepPairing, { immediate: true });
  return renderScreen(useAtomValue(liveScreenAtom));
}

function DemoDisplay() {
  return (
    <View style={styles.fill}>
      {renderScreen(useAtomValue(demoScreenAtom))}
      <DemoBar />
    </View>
  );
}

/** Live follows the paired room; the demo plays the fixture script and never calls a server. */
export function DisplayScreen() {
  return DisplayMode.$match(useAtomValue(displayModeAtom), {
    Live: () => <LiveDisplay />,
    Demo: () => <DemoDisplay />,
  });
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
