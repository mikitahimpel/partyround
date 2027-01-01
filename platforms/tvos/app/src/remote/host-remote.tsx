import { useAtomSet } from "@effect/atom-react";
import {
  type HostControl,
  type HostDialogShape,
  type HostPress,
  type HostRemote,
  playPausePress,
  pressDisplayHostAtom,
  pressOf,
} from "@partyround/client-display";
import type { UiLocale } from "@partyround/schema";
import { Effect } from "effect";
import { createContext, useCallback, useContext, useMemo } from "react";
import { Alert, type TVRemoteEvent, useTVEventHandler } from "react-native";

import { useTvCopy, useTvLocale } from "../i18n/use-tv-copy.ts";

/**
 * The remote of a TV linked to the room's host. Only the live display provides it, so the demo
 * and a guest TV draw no controls.
 */
export const HostRemoteContext = createContext<HostRemote | null>(null);

export const useHostRemote = (): HostRemote | null => useContext(HostRemoteContext);

/** Whether the bar or the board holds a control, so focus starts there, not on Settings. */
export const useRemoteTakesFocus = (): boolean => {
  const controls = useHostRemote()?.controls;
  if (controls === undefined) return false;
  return controls.actions.length + controls.picks.length > 0;
};

const PLAY_PAUSE_EVENT = "playPause";

interface AlertButtons {
  readonly cancel: string;
  readonly ok: string;
}

/**
 * The system alert as the host's dialogs. Cancel comes first with the cancel style, so Menu on
 * the remote always backs out of a dangerous step.
 */
const alertDialogs = (locale: UiLocale, buttons: AlertButtons): HostDialogShape => ({
  confirm: (confirm) =>
    Effect.callback<boolean>((resume) => {
      Alert.alert(confirm.title[locale], confirm.message[locale], [
        { text: buttons.cancel, style: "cancel", onPress: () => resume(Effect.succeed(false)) },
        {
          text: confirm.action[locale],
          style: "destructive",
          onPress: () => resume(Effect.succeed(true)),
        },
      ]);
    }),
  tell: (title, message) =>
    Effect.callback<void>((resume) => {
      Alert.alert(title[locale], message[locale], [
        { text: buttons.ok, onPress: () => resume(Effect.void) },
      ]);
    }),
});

/** Presses a control through `pressHost`, the same press as the phone's and the web's. */
export function useHostPress(remote: HostRemote) {
  const locale = useTvLocale();
  const copy = useTvCopy().settings;
  const press = useAtomSet(pressDisplayHostAtom);
  const dialogs = useMemo(
    () => alertDialogs(locale, { cancel: copy.cancel, ok: copy.ok }),
    [locale, copy.cancel, copy.ok],
  );
  return useCallback(
    (hostPress: HostPress) => press({ remote, press: hostPress, dialogs }),
    [dialogs, press, remote],
  );
}

/** Play/Pause presses the moment's primary step; it never reaches a step that asks first. */
export function usePlayPause(remote: HostRemote, press: (press: HostPress) => void) {
  const onRemote = useCallback(
    (event: TVRemoteEvent) => {
      if (event.eventType !== PLAY_PAUSE_EVENT) return;
      const primary = playPausePress(remote.controls, Date.now());
      if (primary !== null) press(primary);
    },
    [press, remote.controls],
  );
  useTVEventHandler(onRemote);
}

export const pressControl =
  (press: (press: HostPress) => void, control: HostControl<unknown>) => () =>
    press(pressOf(control));
