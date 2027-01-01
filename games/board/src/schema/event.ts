import { Schema } from "effect";
import { PlayerId } from "@partyround/game-sdk";
import { SetSummary, Special } from "./question-set";
import { Cell, HostMode, RoundNumber, Standing, VerdictSource } from "./state";

// Events reach every player, so none carries an answer, a bid or a wager before it is public.
export const BoardEvent = Schema.TaggedUnion({
  SetPicked: { set: SetSummary },
  GameBegan: { contestants: Schema.Number, chooserId: PlayerId },
  RoundStarted: { round: RoundNumber, chooserId: PlayerId },
  CellPicked: { cell: Cell, value: Schema.Number, special: Schema.NullOr(Special) },
  Gifted: { from: PlayerId, to: PlayerId },
  BidPlaced: { playerId: PlayerId },
  BidWon: { playerId: PlayerId, stake: Schema.Number },
  EarlyPress: { playerId: PlayerId, until: Schema.Number },
  BuzzersOpened: { closesAt: Schema.Number },
  Buzzed: { playerId: PlayerId },
  Judged: { playerId: PlayerId, correct: Schema.Boolean, points: Schema.Int },
  TimeUp: {},
  AnswerRevealed: { cell: Cell },
  FinalStarted: { finalists: Schema.Array(PlayerId) },
  Wagered: { playerId: PlayerId },
  FinalAnswered: { playerId: PlayerId },
  FinalJudged: { playerId: PlayerId, correct: Schema.Boolean, points: Schema.Int },
  GameEnded: { standings: Schema.Array(Standing) },
  GameReset: {},
  // A game without a host.
  HostChosen: { host: HostMode },
  AnswerSubmitted: { playerId: PlayerId, response: Schema.String },
  AnswerChecked: {
    playerId: PlayerId,
    correct: Schema.Boolean,
    by: VerdictSource,
    points: Schema.Int,
  },
  VoteOpened: { playerId: PlayerId, voters: Schema.Array(PlayerId), closesAt: Schema.Number },
  VoteCast: { playerId: PlayerId },
});
export type BoardEvent = typeof BoardEvent.Type;
