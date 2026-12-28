import { Data } from "effect";
import type { DisplayPairing, DisplayRegistration } from "@partyround/protocol-display";
import type { DisplayCredentials } from "./display-credentials";

export type PairingState = Data.TaggedEnum<{
  Registering: {};
  Checking: { readonly display: DisplayCredentials };
  Unpaired: {
    readonly display: DisplayCredentials;
    readonly code: string;
    readonly expiresAt: number;
  };
  Paired: { readonly display: DisplayCredentials; readonly roomCode: string };
  Expired: {};
  Revoked: {};
}>;
export const PairingState = Data.taggedEnum<PairingState>();

export type PairingInput = Data.TaggedEnum<{
  Resume: { readonly display: DisplayCredentials };
  Renew: {};
  Registered: { readonly registration: DisplayRegistration };
  Polled: { readonly display: DisplayCredentials; readonly pairing: DisplayPairing };
}>;
export const PairingInput = Data.taggedEnum<PairingInput>();
