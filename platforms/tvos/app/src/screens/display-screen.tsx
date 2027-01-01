import {
  RegistryContext,
  useAtom,
  useAtomSet,
  useAtomSubscribe,
  useAtomValue,
} from "@effect/atom-react";
import {
  type DisplayCredentials,
  displayOf,
  displayPairingAtom,
  forgetDisplayAtom,
  type PairingState,
  signOutDisplayAtom,
} from "@partyround/client-session";
import { Option } from "effect";
import { useCallback, useContext } from "react";
import { useTVEventHandler, type TVRemoteEvent } from "react-native";

import {
  hostRemoteAtom,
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
import { SettingsSheet, type TvAccount } from "../settings/settings-sheet.tsx";
import { displayModeAtom, liveScreenAtom } from "../state/display-atoms.ts";
import { HostPicks } from "../remote/host-picks.tsx";
import { useBackToRooms } from "../room/back-to-rooms.ts";
import { HostRemoteContext } from "../remote/host-remote.tsx";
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

// A room the TV's host chose, as opposed to one it was paired to with a code.
const inHostsRoom = (pairing: PairingState): boolean =>
  pairing._tag === "Paired" && pairing.owner !== undefined;

const ownerOf = (pairing: PairingState) => {
  if (pairing._tag === "Paired") return pairing.owner ?? null;
  if (pairing._tag === "Linked") return pairing.owner;
  return null;
};

const accountOf = (pairing: PairingState): TvAccount => ({
  display: Option.getOrNull(displayOf(pairing)),
  owner: ownerOf(pairing),
});

// The demo has no display of its own, so it offers no sign-in.
const NO_ACCOUNT: TvAccount = { display: null, owner: null };

type SettingsHostProps = {
  readonly pairedRoom: string | null;
  readonly account: TvAccount;
  readonly onPairAgain: () => void;
  readonly onSignOut: () => void;
};

// The panel is drawn beside the screen, not instead of it: the room and its socket stay live.
function SettingsHost({ pairedRoom, account, onPairAgain, onSignOut }: SettingsHostProps) {
  const [open, setOpen] = useAtom(settingsOpenAtom);
  return (
    <SettingsSheet
      visible={open}
      pairedRoom={pairedRoom}
      account={account}
      onClose={() => setOpen(false)}
      onPairAgain={onPairAgain}
      onSignOut={onSignOut}
    />
  );
}

// Signing out ends the link on the server first, then starts again as a new display.
function useSignOut(display: DisplayCredentials | null) {
  const signOut = useAtomSet(signOutDisplayAtom);
  return useCallback(() => {
    if (display === null) return;
    forgetStoredDisplay(settingsStore);
    signOut(display);
  }, [display, signOut]);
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
  const pairing = useAtomValue(displayPairingAtom);
  const account = accountOf(pairing);
  const pairAgain = usePairAgain();
  const signOut = useSignOut(account.display);
  useBackToRooms(account.display, inHostsRoom(pairing));
  useDemoSwitch(demoEntryOf(screen));
  const remote = useAtomValue(hostRemoteAtom);
  return (
    <HostRemoteContext value={remote}>
      <HostPicks remote={remote}>
        <TvScreenView screen={screen} />
      </HostPicks>
      <SettingsHost
        pairedRoom={pairedRoomOf(pairing)}
        account={account}
        onPairAgain={pairAgain}
        onSignOut={signOut}
      />
    </HostRemoteContext>
  );
}

const exitDemo = DisplayModeEvent.ExitDemo();

// The demo is never paired, so it offers nothing to pair again or sign out of.
const noPairing = () => undefined;

function DemoDisplay() {
  useDemoSwitch(exitDemo);
  return (
    <>
      <TvScreenView screen={useAtomValue(demoScreenAtom)} />
      <SettingsHost
        pairedRoom={null}
        account={NO_ACCOUNT}
        onPairAgain={noPairing}
        onSignOut={noPairing}
      />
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
