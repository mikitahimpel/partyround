import { Schema } from "effect";
import { PlayerId } from "@partyround/game-sdk";
import { FINAL_RESPONSE_MAX_LENGTH } from "../rules";
import { QuestionSet } from "./question-set";
import { HostMode, JudgeCall, RowIndex, ThemeIndex } from "./state";

const Amount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
// A timer names the deadline it was set for, so one that fires after its phase moved on is stale.
const Deadline = { at: Schema.Number };

export const BoardAction = Schema.TaggedUnion({
  // The host, before the game. A pack's round settings may say who judges.
  PickSet: { set: QuestionSet, host: Schema.optional(HostMode) },
  SetHost: { host: HostMode },
  Begin: {},
  // The player in control, or the host on their behalf.
  PickCell: { theme: ThemeIndex, row: RowIndex },
  Gift: { to: PlayerId },
  // Contestants.
  Buzz: {},
  PlaceBid: { amount: Amount },
  PassBid: {},
  Wager: { wager: Amount },
  AnswerFinal: {
    response: Schema.Trim.check(Schema.isMaxLength(FINAL_RESPONSE_MAX_LENGTH)),
  },
  // Contestants, in a game without a host: the responder types, the others vote on a close call.
  SubmitAnswer: {
    text: Schema.Trim.check(Schema.isMaxLength(FINAL_RESPONSE_MAX_LENGTH)),
  },
  Vote: { accept: Schema.Boolean },
  // The server, with the AI judge's call on the request `id`.
  JudgeAnswered: { id: Schema.String, verdict: JudgeCall },
  // The host, judging and moving the game on.
  Judge: { correct: Schema.Boolean },
  Reveal: {},
  Continue: {},
  EndRound: {},
  JudgeFinal: { correct: Schema.Boolean },
  PlayAgain: {},
  // The clock.
  BuzzersOpen: Deadline,
  BuzzWindowClosed: Deadline,
  BidsClosed: Deadline,
  WagersClosed: Deadline,
  FinalAnswersClosed: Deadline,
  AnswerClosed: Deadline,
  JudgeTimedOut: Deadline,
  VotesClosed: Deadline,
  RevealHeld: Deadline,
});
export type BoardAction = typeof BoardAction.Type;
