import { Schema } from "effect";

export class DisplaySourceUnavailable extends Schema.TaggedError<DisplaySourceUnavailable>()(
  "DisplaySourceUnavailable",
  { message: Schema.String },
) {}

export class PairingCodeUnavailable extends Schema.TaggedError<PairingCodeUnavailable>()(
  "PairingCodeUnavailable",
  { message: Schema.String },
) {}
