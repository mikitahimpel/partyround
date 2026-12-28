import { Schema } from "effect";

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
