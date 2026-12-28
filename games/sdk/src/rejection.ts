import { Result, Schema } from "effect";

export const RejectionReason = Schema.Literals([
  "WrongPhase",
  "NotHost",
  "NotSeated",
  "NotYourTurn",
  "NotFound",
  "AlreadyDone",
  "NotEnoughPlayers",
  "PlayersNotReady",
  "Invalid",
]);
export type RejectionReason = typeof RejectionReason.Type;

export class Rejected extends Schema.TaggedError<Rejected>()("Rejected", {
  reason: RejectionReason,
  message: Schema.String,
}) {}

export const reject = (reason: RejectionReason, message: string) =>
  Result.fail(new Rejected({ reason, message }));
