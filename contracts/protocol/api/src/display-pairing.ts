import { Schema, SchemaTransformation } from "effect";

export const PAIRING_CODE_LENGTH = 6;
// No 0/O, 1/I/L: the code is read off a TV across a room and typed on a phone.
export const PAIRING_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const PAIRING_CODE_PATTERN = new RegExp(
  `^[${PAIRING_CODE_ALPHABET}]{${PAIRING_CODE_LENGTH}}$`,
  "u",
);

export const PairingCode = Schema.String.check(Schema.isPattern(PAIRING_CODE_PATTERN));
export type PairingCode = typeof PairingCode.Type;

export const PairingCodeInput = Schema.Trim.pipe(
  Schema.decode(SchemaTransformation.toUpperCase()),
  Schema.decodeTo(PairingCode),
);

export const DisplayId = Schema.String.check(Schema.isNonEmpty());
export type DisplayId = typeof DisplayId.Type;

export const DisplayPairing = Schema.TaggedUnion({
  Unpaired: { code: PairingCode, expiresAt: Schema.Number },
  Paired: { roomCode: Schema.String },
  Expired: {},
  Revoked: {},
});
export type DisplayPairing = typeof DisplayPairing.Type;

export const DisplayRegistration = Schema.Struct({
  displayId: DisplayId,
  token: Schema.String,
  pairing: DisplayPairing.cases.Unpaired,
});
export type DisplayRegistration = typeof DisplayRegistration.Type;

export const PairedDisplay = Schema.Struct({
  displayId: DisplayId,
  pairedAt: Schema.Number,
});
export type PairedDisplay = typeof PairedDisplay.Type;
