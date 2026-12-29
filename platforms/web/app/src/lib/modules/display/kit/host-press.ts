import { Effect } from "effect";
import { getContext, setContext } from "svelte";
import { HostPress, type HostDialogShape, type HostRemote } from "@partyround/client-display";
import type { UiLocale } from "@partyround/schema";
import type { GridPicks } from "./grid-picks";

/**
 * The browser's own dialogs stand in for the system alert: OK and Cancel, and Escape or a TV
 * browser remote's Back cancels.
 */
export const browserDialogs = (locale: UiLocale): HostDialogShape => ({
  confirm: (confirm) =>
    Effect.sync(() => window.confirm(`${confirm.title[locale]}\n\n${confirm.message[locale]}`)),
  tell: (title, message) =>
    Effect.sync(() => window.alert(`${title[locale]}\n\n${message[locale]}`)),
});

/** Presses a host control on this display; see `pressHost` in client/session. */
export type PressHost = (press: HostPress) => void;

/** The board's open cells the host may pick, keyed as the Grid keys them. */
export const gridPicksOf = (
  remote: HostRemote | null,
  press: PressHost,
  locale: UiLocale,
): GridPicks => {
  const picks = new Map((remote?.controls.picks ?? []).map((pick) => [pick.key, pick]));
  return (key) => {
    const pick = picks.get(key);
    if (pick === undefined) return null;
    return { label: pick.label[locale], onPick: () => press(HostPress.Send({ step: pick.step })) };
  };
};

const HOST_PRESS = Symbol("host press");

export const setHostPress = (press: PressHost) => setContext(HOST_PRESS, press);

export const useHostPress = (): PressHost => {
  const press = getContext<PressHost | undefined>(HOST_PRESS);
  if (press === undefined) throw new Error("The host bar needs setHostPress above it");
  return press;
};
