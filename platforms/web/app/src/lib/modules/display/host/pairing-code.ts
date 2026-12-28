import { Schema } from "effect";
import { PairingCode } from "@partyround/protocol-display";

const isPairingCode = Schema.is(PairingCode);

// People read the code off a screen: spaces and lower case are forgiven before it is checked.
export const normalizePairingCode = (typed: string) => typed.replace(/\s+/g, "").toUpperCase();

export const validPairingCode = (typed: string): string | null => {
  const code = normalizePairingCode(typed);
  return isPairingCode(code) ? code : null;
};
