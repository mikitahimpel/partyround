import { Data } from "effect";
import type {
  DisplayPairing,
  DisplayRegistration,
  LinkedOwner,
  OwnedRoom,
} from "@partyround/protocol-display";
import type { DisplayCredentials } from "./display-credentials";

export type PairingState = Data.TaggedEnum<{
  Registering: {};
  Checking: { readonly display: DisplayCredentials };
  Unpaired: {
    readonly display: DisplayCredentials;
    readonly code: string;
    readonly expiresAt: number;
  };
  /** `owner` when the display is linked to a host's account and follows their rooms. */
  Paired: {
    readonly display: DisplayCredentials;
    readonly roomCode: string;
    readonly owner?: LinkedOwner;
  };
  /** Linked to a host's account, with none of their rooms open: it offers them. */
  Linked: {
    readonly display: DisplayCredentials;
    readonly owner: LinkedOwner;
    readonly rooms: ReadonlyArray<OwnedRoom>;
  };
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
