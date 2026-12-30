import { Data } from "effect";
import type { PairingState } from "@partyround/client-session";

/** What a tab the host opened for one room does next with its own pairing. */
export type SelfPairStep = Data.TaggedEnum<{
  /** Nothing to do yet: the display is registering, checking, or already offered this code. */
  Wait: {};
  /** Pair the code on screen with the host's room. */
  Offer: { readonly code: string };
  /** The tab still shows another room from an earlier visit: start over as a new display. */
  Forget: {};
  /** The display shows the host's room. */
  Done: {};
}>;
export const SelfPairStep = Data.taggedEnum<SelfPairStep>();

const sameRoom = (left: string, right: string) => left.toUpperCase() === right.toUpperCase();

/**
 * The step towards showing `roomCode`, given the display's pairing and the code it last offered.
 * A display kept from an earlier visit may be paired with another room; the host asked for this
 * one, so that pairing is dropped rather than shown.
 */
export const selfPairStep = (
  pairing: PairingState,
  roomCode: string,
  offered: string | null,
): SelfPairStep => {
  if (pairing._tag === "Paired") {
    return sameRoom(pairing.roomCode, roomCode) ? SelfPairStep.Done() : SelfPairStep.Forget();
  }
  if (pairing._tag === "Unpaired" && pairing.code !== offered) {
    return SelfPairStep.Offer({ code: pairing.code });
  }
  return SelfPairStep.Wait();
};
