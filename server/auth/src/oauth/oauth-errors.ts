import { Schema } from "effect";

export class ConnectedAppNotFoundError extends Schema.TaggedError<ConnectedAppNotFoundError>()(
  "ConnectedAppNotFoundError",
  { clientId: Schema.String },
) {}
