import { Data, Match, Result } from "effect";
import { PairingRejected, type PairingRejection } from "./display-errors";
import type { StoredPairing } from "./display-repository";

export type PairingInput = Data.TaggedEnum<{
  Claim: { readonly roomCode: string; readonly now: number };
  Tick: { readonly now: number };
  Revoke: {};
}>;
export const PairingInput = Data.taggedEnum<PairingInput>();

export type PairingTransition = Result.Result<StoredPairing, PairingRejected>;

type Unpaired = Extract<StoredPairing, { readonly _tag: "Unpaired" }>;

const MESSAGES: Record<PairingRejection, string> = {
  CodeExpired: "The pairing code has expired",
  AlreadyPaired: "The pairing code was already used",
  Revoked: "The display was revoked",
  NotPaired: "The display is not paired",
  NotLinked: "The display is not linked to an account",
  NotYourRoom: "The room belongs to someone else",
};

const EXPIRED: StoredPairing = { _tag: "Expired" };
const REVOKED: StoredPairing = { _tag: "Revoked" };

const paired = (roomCode: string): StoredPairing => ({ _tag: "Paired", roomCode });

export const rejection = (reason: PairingRejection) =>
  new PairingRejected({ reason, message: MESSAGES[reason] });

const reject = (reason: PairingRejection): PairingTransition => Result.fail(rejection(reason));

const isOpen = (state: Unpaired, now: number) => now < state.expiresAt;

const fromUnpaired = (state: Unpaired, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: ({ roomCode, now }) =>
      isOpen(state, now) ? Result.succeed(paired(roomCode)) : reject("CodeExpired"),
    Tick: ({ now }) => Result.succeed(isOpen(state, now) ? state : EXPIRED),
    Revoke: () => reject("NotPaired"),
  });

const fromPaired = (state: StoredPairing, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: () => reject("AlreadyPaired"),
    Tick: () => Result.succeed(state),
    Revoke: () => Result.succeed(REVOKED),
  });

const fromExpired = (state: StoredPairing, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: () => reject("CodeExpired"),
    Tick: () => Result.succeed(state),
    Revoke: () => reject("NotPaired"),
  });

const fromRevoked = (state: StoredPairing, input: PairingInput): PairingTransition =>
  PairingInput.$match(input, {
    Claim: () => reject("Revoked"),
    Tick: () => Result.succeed(state),
    Revoke: () => Result.succeed(state),
  });

export const transitionPairing = (state: StoredPairing, input: PairingInput): PairingTransition =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Unpaired: (unpaired) => fromUnpaired(unpaired, input),
      Paired: (paired) => fromPaired(paired, input),
      Expired: (expired) => fromExpired(expired, input),
      Revoked: (revoked) => fromRevoked(revoked, input),
    }),
  );
