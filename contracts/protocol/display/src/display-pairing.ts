import { Schema, SchemaTransformation } from "effect";
import { GameModeId, RoomStatus } from "@partyround/schema";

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

/** The host a TV is linked to, as the TV names them. */
export const LinkedOwner = Schema.Struct({ name: Schema.String });
export type LinkedOwner = typeof LinkedOwner.Type;

/**
 * One of the linked host's rooms, for the TV to offer. `status` is optional so a TV that is
 * newer than the server still reads its list; a room without one reads as not started.
 */
export const OwnedRoom = Schema.Struct({
  code: Schema.String,
  name: Schema.String,
  mode: GameModeId,
  status: Schema.optional(RoomStatus),
});
export type OwnedRoom = typeof OwnedRoom.Type;

/**
 * Where a display stands. A display linked to a host's account follows the room that host opened
 * last (`Paired` with an `owner`); with no room open it offers the host's rooms (`Linked`).
 */
export const DisplayPairing = Schema.TaggedUnion({
  Unpaired: { code: PairingCode, expiresAt: Schema.Number },
  Paired: { roomCode: Schema.String, owner: Schema.optional(LinkedOwner) },
  Linked: { owner: LinkedOwner, rooms: Schema.Array(OwnedRoom) },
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

/** The code a TV shows to be linked to an account, confirmed on the web before it expires. */
export const LinkCode = Schema.Struct({ code: PairingCode, expiresAt: Schema.Number });
export type LinkCode = typeof LinkCode.Type;

/** A TV linked to the signed-in host, as their account lists it. */
export const LinkedDisplay = Schema.Struct({
  displayId: DisplayId,
  linkedAt: Schema.Number,
  /** The room it shows now, if any. */
  roomCode: Schema.NullOr(Schema.String),
});
export type LinkedDisplay = typeof LinkedDisplay.Type;
