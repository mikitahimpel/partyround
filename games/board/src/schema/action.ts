import { Schema } from "effect";
import { PlayerId } from "@partyround/game-sdk";
import { FINAL_RESPONSE_MAX_LENGTH } from "../rules";
import { QuestionSet } from "./question-set";
import { RowIndex, ThemeIndex } from "./state";

const Amount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
// A timer names the deadline it was set for, so one that fires after its phase moved on is stale.
const Deadline = { at: Schema.Number };

export const BoardAction = Schema.TaggedUnion({
  // The host, before the game.
  PickSet: { set: QuestionSet },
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
  // The host, judging and moving the game on.
  Judge: { correct: Schema.Boolean },
  Reveal: {},
  // `early`: the host held the button down to skip the time players get to read the answer.
  Continue: { early: Schema.optional(Schema.Boolean) },
  EndRound: {},
  JudgeFinal: { correct: Schema.Boolean },
  PlayAgain: {},
  // The clock.
  BuzzersOpen: Deadline,
  BuzzWindowClosed: Deadline,
  BidsClosed: Deadline,
  WagersClosed: Deadline,
  FinalAnswersClosed: Deadline,
});
export type BoardAction = typeof BoardAction.Type;
