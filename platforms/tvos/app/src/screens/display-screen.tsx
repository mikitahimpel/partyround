import {
  RegistryContext,
  useAtom,
  useAtomSet,
  useAtomSubscribe,
  useAtomValue,
} from "@effect/atom-react";
import {
  displayPairingAtom,
  forgetDisplayAtom,
  type PairingState,
} from "@partyround/client-session";
import { useCallback, useContext } from "react";
import { useTVEventHandler, type TVRemoteEvent } from "react-native";

import {
  demoScreenAtom,
  DisplayMode,
  DisplayModeEvent,
  followSwitch,
  forgetStoredDisplay,
  gameSwitchAtom,
  type GameSwitch,
  keepDisplay,
  type TvScreen,
} from "@partyround/client-display";
import { settingsStore } from "../display/settings-store.ts";
import { settingsOpenAtom } from "../settings/settings-atoms.ts";
import { SettingsSheet } from "../settings/settings-sheet.tsx";
import { displayModeAtom, liveScreenAtom } from "../state/display-atoms.ts";
import { TvScreenView } from "./tv-screen-view.tsx";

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

const pairedRoomOf = (pairing: PairingState): string | null =>
  pairing._tag === "Paired" ? pairing.roomCode : null;

type SettingsHostProps = {
  readonly pairedRoom: string | null;
  readonly onPairAgain: () => void;
};

// The panel is drawn beside the screen, not instead of it: the room and its socket stay live.
function SettingsHost({ pairedRoom, onPairAgain }: SettingsHostProps) {
  const [open, setOpen] = useAtom(settingsOpenAtom);
  return (
    <SettingsSheet
      visible={open}
      pairedRoom={pairedRoom}
      onClose={() => setOpen(false)}
      onPairAgain={onPairAgain}
    />
  );
}

function usePairAgain() {
  const forget = useAtomSet(forgetDisplayAtom);
  return useCallback(() => {
    forgetStoredDisplay(settingsStore);
    forget();
  }, [forget]);
}

function LiveDisplay() {
  useAtomSubscribe(displayPairingAtom, keepPairing, { immediate: true });
  useFollowGameSwitch();
  const screen = useAtomValue(liveScreenAtom);
  const pairedRoom = pairedRoomOf(useAtomValue(displayPairingAtom));
  const pairAgain = usePairAgain();
  useDemoSwitch(demoEntryOf(screen));
  return (
    <>
      <TvScreenView screen={screen} />
      <SettingsHost pairedRoom={pairedRoom} onPairAgain={pairAgain} />
    </>
  );
}

const exitDemo = DisplayModeEvent.ExitDemo();

// The demo is never paired, so it offers nothing to pair again.
const noPairing = () => undefined;

function DemoDisplay() {
  useDemoSwitch(exitDemo);
  return (
    <>
      <TvScreenView screen={useAtomValue(demoScreenAtom)} />
      <SettingsHost pairedRoom={null} onPairAgain={noPairing} />
    </>
  );
}

/** Live follows the paired room; the demo plays the fixture script and never calls a server. */
export function DisplayScreen() {
  return DisplayMode.$match(useAtomValue(displayModeAtom), {
    Live: () => <LiveDisplay />,
    Demo: () => <DemoDisplay />,
  });
}
