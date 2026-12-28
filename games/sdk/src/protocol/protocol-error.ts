import { Schema } from "effect";

export const ProtocolReason = Schema.Literals(["MalformedMessage", "UnknownMessage"]);
export type ProtocolReason = typeof ProtocolReason.Type;

export class ProtocolError extends Schema.TaggedError<ProtocolError>()("ProtocolError", {
  reason: ProtocolReason,
  message: Schema.String,
}) {}
