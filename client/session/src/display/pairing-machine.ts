import { Match, Option } from "effect";
import type { DisplayPairing } from "@partyround/protocol-display";
import { credentialsOfRegistration, type DisplayCredentials } from "./display-credentials";
import { PairingInput, PairingState } from "./pairing-state";

const fromServer = (display: DisplayCredentials, pairing: DisplayPairing): PairingState =>
  Match.valueTags(pairing, {
    Unpaired: ({ code, expiresAt }) => PairingState.Unpaired({ display, code, expiresAt }),
    Paired: ({ roomCode, owner }) => PairingState.Paired({ display, roomCode, owner }),
    Linked: ({ owner, rooms }) => PairingState.Linked({ display, owner, rooms }),
    Expired: () => PairingState.Expired(),
    Revoked: () => PairingState.Revoked(),
  });

export const displayOf = (state: PairingState): Option.Option<DisplayCredentials> =>
  PairingState.$match(state, {
    Registering: () => Option.none(),
    Checking: ({ display }) => Option.some(display),
    Unpaired: ({ display }) => Option.some(display),
    Paired: ({ display }) => Option.some(display),
    Linked: ({ display }) => Option.some(display),
    Expired: () => Option.none(),
    Revoked: () => Option.none(),
  });

// A poll that answers for an older registration than the one on screen is stale.
const isCurrent = (state: PairingState, display: DisplayCredentials) =>
  Option.match(displayOf(state), {
    onNone: () => false,
    onSome: (current) => current.displayId === display.displayId,
  });

const polled = (state: PairingState, display: DisplayCredentials, pairing: DisplayPairing) =>
  isCurrent(state, display) ? fromServer(display, pairing) : state;

export const transitionPairing = (state: PairingState, input: PairingInput): PairingState =>
  PairingInput.$match(input, {
    Resume: ({ display }) => PairingState.Checking({ display }),
    Renew: () => PairingState.Registering(),
    Registered: ({ registration }) =>
      fromServer(credentialsOfRegistration(registration), registration.pairing),
    Polled: ({ display, pairing }) => polled(state, display, pairing),
  });

export const initialPairing: PairingState = PairingState.Registering();
