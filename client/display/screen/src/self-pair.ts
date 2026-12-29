import { Data } from "effect";
import type { PairingState } from "@partyround/client-session";

/** What a tab the host opened for one room does next with its own pairing. */
export type SelfPairStep = Data.TaggedEnum<{
  /** Nothing to do yet: the display is registering, checking, or already settled this state. */
  Wait: {};
  /**
   * Hand the pairing to `selfLinkDisplayAtom`: it checks the room is the account's, then points
   * a linked display at it, or links or pairs a fresh one. `key` names the attempt, so each code
   * or link is tried once and a refusal leaves the code on screen to type.
   */
  Settle: { readonly key: string; readonly pairing: PairingState };
  /** The tab shows another room through a code pairing from an earlier visit: start over. */
  Forget: {};
  /** The display shows the host's room. */
  Done: {};
}>;
export const SelfPairStep = Data.taggedEnum<SelfPairStep>();

const sameRoom = (left: string, right: string) => left.toUpperCase() === right.toUpperCase();

const settle = (key: string, pairing: PairingState, tried: string | null): SelfPairStep =>
  key === tried ? SelfPairStep.Wait() : SelfPairStep.Settle({ key, pairing });

/**
 * The step towards showing `roomCode`, given the display's pairing and the last attempt's key.
 * A display linked to an account is reused for this room rather than replaced; a display paired
 * by code with another room can't be pointed elsewhere, so it is dropped and registers anew.
 */
export const selfPairStep = (
  pairing: PairingState,
  roomCode: string,
  tried: string | null,
): SelfPairStep => {
  switch (pairing._tag) {
    case "Paired":
      if (sameRoom(pairing.roomCode, roomCode)) return SelfPairStep.Done();
      if (pairing.owner === undefined) return SelfPairStep.Forget();
      return settle(pairing.display.displayId, pairing, tried);
    case "Linked":
      return settle(pairing.display.displayId, pairing, tried);
    case "Unpaired":
      return settle(pairing.code, pairing, tried);
    default:
      return SelfPairStep.Wait();
  }
};
