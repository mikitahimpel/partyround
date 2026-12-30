import { Data } from "effect";
import type { Localized } from "@partyround/schema";
import type { HostConfirm, HostControl, HostStep } from "./host-control";

/** What pressing a control does: send its step, ask first, or say what it waits for. */
export type HostPress = Data.TaggedEnum<{
  Send: { readonly step: HostStep<unknown> };
  Confirm: { readonly confirm: HostConfirm; readonly step: HostStep<unknown> };
  Explain: { readonly message: Localized };
}>;
export const HostPress = Data.taggedEnum<HostPress>();

/** The same press on every screen: the phone's host bar and the TV's remote. */
export const pressOf = (control: HostControl<unknown>): HostPress => {
  if (control.waiting !== null) return HostPress.Explain({ message: control.waiting });
  if (control.confirm !== null) {
    return HostPress.Confirm({ confirm: control.confirm, step: control.step });
  }
  return HostPress.Send({ step: control.step });
};
