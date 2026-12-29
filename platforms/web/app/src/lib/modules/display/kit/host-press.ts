import { getContext, setContext } from "svelte";
import { HostPress, remoteCopy, type HostRemote, type HostStep } from "@partyround/client-display";
import type { UiLocale } from "@partyround/schema";
import type { GridPicks } from "./grid-picks";

/** Sends one step; resolves to the server's refusal, or null once the room took it. */
export type SendStep = (step: HostStep<unknown>) => Promise<string | null>;

/**
 * What pressing a host control does in a browser. The browser's own dialogs stand in for the
 * system alert: OK and Cancel, and Escape or a TV remote's Back cancels.
 */
export const makeHostPress = (send: SendStep, locale: UiLocale) => {
  const sendAndReport = async (step: HostStep<unknown>) => {
    const refusal = await send(step);
    if (refusal !== null) window.alert(`${remoteCopy.refused[locale]}\n\n${refusal}`);
  };
  return HostPress.$match({
    Send: ({ step }) => void sendAndReport(step),
    Confirm: ({ confirm, step }) => {
      const go = window.confirm(`${confirm.title[locale]}\n\n${confirm.message[locale]}`);
      if (go) void sendAndReport(step);
    },
    Explain: ({ message }) => window.alert(message[locale]),
  });
};

export type PressHost = ReturnType<typeof makeHostPress>;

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
