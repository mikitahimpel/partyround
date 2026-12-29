import { Schema } from "effect";
import { TvNotHostReason } from "@partyround/protocol-display";

export const PairingRejection = Schema.Literals([
  "CodeExpired",
  "AlreadyPaired",
  "Revoked",
  "NotPaired",
  "NotLinked",
  "NotYourRoom",
]);
export type PairingRejection = typeof PairingRejection.Type;

export class PairingRejected extends Schema.TaggedError<PairingRejected>()("PairingRejected", {
  reason: PairingRejection,
  message: Schema.String,
}) {}

export class DisplayNotFoundError extends Schema.TaggedError<DisplayNotFoundError>()(
  "DisplayNotFoundError",
  { displayId: Schema.String },
) {}

export class PairingCodeNotFoundError extends Schema.TaggedError<PairingCodeNotFoundError>()(
  "PairingCodeNotFoundError",
  { code: Schema.String },
) {}

/** The TV may show the room but not steer it: it is not linked to the room owner's account. */
export class DisplayNotHostError extends Schema.TaggedError<DisplayNotHostError>()(
  "DisplayNotHostError",
  { reason: TvNotHostReason, message: Schema.String },
) {}
