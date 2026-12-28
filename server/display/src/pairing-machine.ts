import { Data, Match, Result } from "effect";
import type { DisplayPairing } from "@partyround/protocol-display";
import { PairingRejected, type PairingRejection } from "./display-errors";

export type PairingInput = Data.TaggedEnum<{
  Claim: { readonly roomCode: string; readonly now: number };
  Tick: { readonly now: number };
  Revoke: {};
}>;
export const PairingInput = Data.taggedEnum<PairingInput>();

export type PairingTransition = Result.Result<DisplayPairing, PairingRejected>;

type Unpaired = Extract<DisplayPairing, { readonly _tag: "Unpaired" }>;

const MESSAGES: Record<PairingRejection, string> = {
  CodeExpired: "The pairing code has expired",
  AlreadyPaired: "The pairing code was already used",
  Revoked: "The display was revoked",
  NotPaired: "The display is not paired",
};

const EXPIRED: DisplayPairing = { _tag: "Expired" };
const REVOKED: DisplayPairing = { _tag: "Revoked" };

const paired = (roomCode: string): DisplayPairing => ({ _tag: "Paired", roomCode });

const reject = (reason: PairingRejection): PairingTransition =>
  Result.fail(new PairingRejected({ reason, message: MESSAGES[reason] }));

const isOpen = (state: Unpaired, now: number) => now < state.expiresAt;

const fromUnpaired = (state: Unpaired, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: ({ roomCode, now }) =>
      isOpen(state, now) ? Result.succeed(paired(roomCode)) : reject("CodeExpired"),
    Tick: ({ now }) => Result.succeed(isOpen(state, now) ? state : EXPIRED),
    Revoke: () => reject("NotPaired"),
  });

const fromPaired = (state: DisplayPairing, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: () => reject("AlreadyPaired"),
    Tick: () => Result.succeed(state),
    Revoke: () => Result.succeed(REVOKED),
  });

const fromExpired = (state: DisplayPairing, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: () => reject("CodeExpired"),
    Tick: () => Result.succeed(state),
    Revoke: () => reject("NotPaired"),
  });

const fromRevoked = (state: DisplayPairing, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: () => reject("Revoked"),
    Tick: () => Result.succeed(state),
    Revoke: () => Result.succeed(state),
  });

export const transitionPairing = (state: DisplayPairing, input: PairingInput): PairingTransition =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Unpaired: (unpaired) => fromUnpaired(unpaired, input),
      Paired: (paired) => fromPaired(paired, input),
      Expired: (expired) => fromExpired(expired, input),
      Revoked: (revoked) => fromRevoked(revoked, input),
    }),
  );
