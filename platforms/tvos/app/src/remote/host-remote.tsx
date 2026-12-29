import { useAtomSet } from "@effect/atom-react";
import {
  HostPress,
  type HostRemote,
  playPausePress,
  pressOf,
  remoteCopy,
  type HostControl,
} from "@partyround/client-display";
import { steerRoomAtom } from "@partyround/client-session";
import { Cause, Exit, Predicate } from "effect";
import { createContext, useCallback, useContext, useRef } from "react";
import { Alert, type TVRemoteEvent, useTVEventHandler } from "react-native";

import { useTvLocale } from "../i18n/use-tv-copy.ts";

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

const messageOf = (cause: Cause.Cause<unknown>): string | null => {
  const error = Cause.squash(cause);
  if (Predicate.hasProperty(error, "message") && Predicate.isString(error.message)) {
    return error.message;
  }
  return null;
};

/**
 * Presses a control the way its step asks: sends it, asks first through the system alert
 * (Menu or Cancel backs out), or says what it waits for. One step at a time: a second press
 * while the first is on its way does nothing.
 */
export function useHostPress(remote: HostRemote) {
  const locale = useTvLocale();
  const steer = useAtomSet(steerRoomAtom, { mode: "promiseExit" });
  const sending = useRef(false);

  const send = useCallback(
    async (step: HostRemote["controls"]["actions"][number]["step"]) => {
      if (sending.current) return;
      sending.current = true;
      const exit = await steer({ display: remote.display, roomCode: remote.roomCode, step });
      sending.current = false;
      if (Exit.isSuccess(exit)) return;
      const message = messageOf(exit.cause) ?? "";
      Alert.alert(remoteCopy.refused[locale], message, [{ text: remoteCopy.ok[locale] }]);
    },
    [locale, remote.display, remote.roomCode, steer],
  );

  return useCallback(
    (press: HostPress) =>
      HostPress.$match(press, {
        Send: ({ step }) => void send(step),
        Confirm: ({ confirm, step }) =>
          Alert.alert(confirm.title[locale], confirm.message[locale], [
            { text: remoteCopy.cancel[locale], style: "cancel" },
            { text: confirm.action[locale], style: "destructive", onPress: () => void send(step) },
          ]),
        Explain: ({ message }) =>
          Alert.alert(remoteCopy.notYet[locale], message[locale], [
            { text: remoteCopy.ok[locale] },
          ]),
      }),
    [locale, send],
  );
}

/** Play/Pause presses the moment's primary step; it never reaches a step that asks first. */
export function usePlayPause(remote: HostRemote, press: (press: HostPress) => void) {
  const onRemote = useCallback(
    (event: TVRemoteEvent) => {
      if (event.eventType !== PLAY_PAUSE_EVENT) return;
      const primary = playPausePress(remote.controls);
      if (primary !== null) press(primary);
    },
    [press, remote.controls],
  );
  useTVEventHandler(onRemote);
}

export const pressControl =
  (press: (press: HostPress) => void, control: HostControl<unknown>) => () =>
    press(pressOf(control));
