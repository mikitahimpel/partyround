import { useAtomSet, useAtomSubscribe, useAtomValue } from "@effect/atom-react";
import { displayPairingAtom, type PairingState } from "@partyround/client-session";
import { useCallback } from "react";
import { useTVEventHandler, type TVRemoteEvent } from "react-native";

import { demoScreenAtom } from "../display/demo/demo-display.ts";
import { DisplayMode, DisplayModeEvent } from "../display/display-mode.ts";
import { keepDisplay } from "../display/display-storage.ts";
import { liveScreenAtom } from "../display/live-display.ts";
import { settingsStore } from "../display/settings-store.ts";
import type { TvScreen } from "../display/tv-screen.ts";
import { displayModeAtom } from "../state/display-atoms.ts";
import { renderScreen } from "./tv-screen-view.tsx";

// Holding Play/Pause is the demo's hidden switch: nothing on screen ever offers it.
const DEMO_SWITCH_EVENT = "longPlayPause";

const keepPairing = (pairing: PairingState) => keepDisplay(settingsStore, pairing);

function useDemoSwitch(event: DisplayModeEvent | null) {
  const send = useAtomSet(displayModeAtom);
  const onRemote = useCallback(
    (remote: TVRemoteEvent) => {
      if (event !== null && remote.eventType === DEMO_SWITCH_EVENT) {
        send(event);
      }
    },
    [event, send],
  );
  useTVEventHandler(onRemote);
}

const startDemo = DisplayModeEvent.StartDemo();

// Only the pairing screen lets the demo start, so a hold during a live game does nothing.
const demoEntryOf = (screen: TvScreen) => (screen._tag === "Pairing" ? startDemo : null);

function LiveDisplay() {
  useAtomSubscribe(displayPairingAtom, keepPairing, { immediate: true });
  const screen = useAtomValue(liveScreenAtom);
  useDemoSwitch(demoEntryOf(screen));
  return renderScreen(screen);
}

const exitDemo = DisplayModeEvent.ExitDemo();

function DemoDisplay() {
  useDemoSwitch(exitDemo);
  return renderScreen(useAtomValue(demoScreenAtom));
}

/** Live follows the paired room; the demo plays the fixture script and never calls a server. */
export function DisplayScreen() {
  return DisplayMode.$match(useAtomValue(displayModeAtom), {
    Live: () => <LiveDisplay />,
    Demo: () => <DemoDisplay />,
  });
}
