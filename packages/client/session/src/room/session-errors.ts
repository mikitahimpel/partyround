import { Schema } from "effect";
import { ServerRejectionReason } from "@partyround/game-core";

export class ActionRejected extends Schema.TaggedError<ActionRejected>()("ActionRejected", {
  reason: ServerRejectionReason,
  message: Schema.String,
}) {}

export class ActionTimedOut extends Schema.TaggedError<ActionTimedOut>()("ActionTimedOut", {
  message: Schema.String,
}) {}

export class RoomUnreachable extends Schema.TaggedError<RoomUnreachable>()(
  "RoomUnreachable",
  { message: Schema.String },
) {}

export type ActionError = ActionRejected | ActionTimedOut;
