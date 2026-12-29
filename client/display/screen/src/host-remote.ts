import { Data } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import {
  type DisplayCredentials,
  displayKeyOf,
  displayPairingAtom,
  type PairingState,
  roomAtom,
} from "@partyround/client-session";
import {
  firstFocusedControl,
  type HostConfirm,
  type HostControl,
  type HostControls,
  type HostStep,
  playPauseControl,
} from "@partyround/game-sdk";
import type { Localized } from "@partyround/schema";

import { displayedGames } from "./games.ts";

/**
 * The host's remote on a TV linked to the room's owner: what it can do now, and where to send
 * it. A TV paired with a code, or linked to someone else, has none and only shows the room.
 */
export interface HostRemote {
  readonly display: DisplayCredentials;
  readonly roomCode: string;
  readonly controls: HostControls<unknown>;
}

// Only a TV linked to an account says whose it is; the server checks that it is the owner's.
const steeringPairing = (pairing: PairingState) =>
  pairing._tag === "Paired" && pairing.owner !== undefined ? pairing : null;

/** The remote for the room this display shows, or null when it may not steer it. */
export const hostRemoteAtom: Atom.Atom<HostRemote | null> = Atom.make((get) => {
  const pairing = steeringPairing(get(displayPairingAtom));
  if (pairing === null) return null;
  const room = AsyncResult.getOrElse(get(roomAtom(pairing.roomCode)), () => null);
  if (room === null) return null;
  const key = displayKeyOf(pairing.display, pairing.roomCode);
  const controls = displayedGames[room.mode].hostControls(get, key, room.plan);
  if (controls === null) return null;
  return { display: pairing.display, roomCode: pairing.roomCode, controls };
});

/** What pressing a control does: send its step, ask first, or say what it waits for. */
export type HostPress = Data.TaggedEnum<{
  Send: { readonly step: HostStep<unknown> };
  Confirm: { readonly confirm: HostConfirm; readonly step: HostStep<unknown> };
  Explain: { readonly message: Localized };
}>;
export const HostPress = Data.taggedEnum<HostPress>();

export const pressOf = (control: HostControl<unknown>): HostPress => {
  if (control.waiting !== null) return HostPress.Explain({ message: control.waiting });
  if (control.confirm !== null) {
    return HostPress.Confirm({ confirm: control.confirm, step: control.step });
  }
  return HostPress.Send({ step: control.step });
};

/** Play/Pause on the remote, Space in a browser: the moment's primary step, never a risky one. */
export const playPausePress = (controls: HostControls<unknown>): HostPress | null => {
  const control = playPauseControl(controls);
  return control === undefined ? null : pressOf(control);
};

/** The control focus starts on in each moment. */
export const preferredControlId = (controls: HostControls<unknown>): string | null =>
  firstFocusedControl(controls)?.id ?? null;

/** Words the remote's own alerts use; the controls bring theirs. */
export const remoteCopy = {
  cancel: { en: "Cancel", ru: "Отмена" },
  ok: { en: "OK", ru: "Понятно" },
  notYet: { en: "Not yet", ru: "Пока нельзя" },
  refused: { en: "That didn't work", ru: "Не получилось" },
} satisfies Record<string, Localized>;

export type { HostControl, HostControls, HostStep } from "@partyround/game-sdk";
