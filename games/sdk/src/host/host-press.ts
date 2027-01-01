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

/**
 * A long press on a control that still counts down: its early step, which the game takes before
 * the hold ends. Null for a control with no hold.
 */
export const skipPressOf = (control: HostControl<unknown>): HostPress | null =>
  control.hold === null ? null : HostPress.Send({ step: control.hold.skip });

/** The same press on every screen: the phone's host bar and the TV's remote. */
export const pressOf = (control: HostControl<unknown>): HostPress => {
  if (control.waiting !== null) return HostPress.Explain({ message: control.waiting });
  if (control.confirm !== null) {
    return HostPress.Confirm({ confirm: control.confirm, step: control.step });
  }
  return HostPress.Send({ step: control.step });
};
