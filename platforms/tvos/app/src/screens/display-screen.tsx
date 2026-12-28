import { RegistryContext, useAtomSet, useAtomSubscribe, useAtomValue } from "@effect/atom-react";
import { displayPairingAtom, type PairingState } from "@partyround/client-session";
import { useCallback, useContext } from "react";
import { useTVEventHandler, type TVRemoteEvent } from "react-native";

import {
  demoScreenAtom,
  DisplayMode,
  DisplayModeEvent,
  followSwitch,
  gameSwitchAtom,
  type GameSwitch,
  keepDisplay,
  type TvScreen,
} from "@partyround/client-display";
import { settingsStore } from "../display/settings-store.ts";
import { displayModeAtom, liveScreenAtom } from "../state/display-atoms.ts";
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

// Next game in a game night: reload the room (and redial for the same game) to show it.
function useFollowGameSwitch() {
  const registry = useContext(RegistryContext);
  const follow = useCallback(
    (change: GameSwitch) => followSwitch(change, (atom) => registry.refresh(atom)),
    [registry],
  );
  useAtomSubscribe(gameSwitchAtom, follow, { immediate: true });
}

function LiveDisplay() {
  useAtomSubscribe(displayPairingAtom, keepPairing, { immediate: true });
  useFollowGameSwitch();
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
