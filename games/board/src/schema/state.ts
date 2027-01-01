import { Schema } from "effect";
import { PlayerId } from "@partyround/game-sdk";
import { MAX_QUESTIONS_PER_THEME, MAX_ROUNDS, MAX_THEMES_PER_ROUND } from "../rules";
import { AnswerText, QuestionSet } from "./question-set";

const Rank = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));
const Amount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));

export const RoundNumber = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: MAX_ROUNDS }));
export type RoundNumber = typeof RoundNumber.Type;

export const ThemeIndex = Schema.Int.check(
  Schema.isBetween({ minimum: 0, maximum: MAX_THEMES_PER_ROUND - 1 }),
);
export const RowIndex = Schema.Int.check(
  Schema.isBetween({ minimum: 0, maximum: MAX_QUESTIONS_PER_THEME - 1 }),
);

/** A place on the board: its theme column and its value row. */
export const Cell = Schema.Struct({ theme: ThemeIndex, row: RowIndex });
export type Cell = typeof Cell.Type;

/** Scores go below zero: a wrong answer costs what a right one earns. */
export const Score = Schema.Struct({ playerId: PlayerId, points: Schema.Int });
export type Score = typeof Score.Type;

export const Standing = Schema.Struct({ playerId: PlayerId, points: Schema.Int, rank: Rank });
export type Standing = typeof Standing.Type;

/** One answer given to the question in play and the points it moved. */
export const Attempt = Schema.Struct({ playerId: PlayerId, points: Schema.Int });
export type Attempt = typeof Attempt.Type;

/** A cell once its answer was shown: where it was and who answered it for how much. */
export const PlayedCell = Schema.Struct({
  round: RoundNumber,
  cell: Cell,
  attempts: Schema.Array(Attempt),
});
export type PlayedCell = typeof PlayedCell.Type;

/** Every shown cell of the game, in the order played; absent in games saved before it was kept. */
const Log = Schema.optional(Schema.Array(PlayedCell));

/** What the game carries from question to question. */
export const Table = Schema.Struct({
  set: QuestionSet,
  hostId: PlayerId,
  order: Schema.Array(PlayerId),
  scores: Schema.Array(Score),
  round: RoundNumber,
  played: Schema.Array(Cell),
  chooserId: PlayerId,
  log: Log,
});
export type Table = typeof Table.Type;

/** A player who pressed before the buzzers opened, kept out until `until`. */
export const Lockout = Schema.Struct({ playerId: PlayerId, until: Schema.Number });
export type Lockout = typeof Lockout.Type;

/** A sealed bid for a "bid" cell; `amount` is null for a pass. */
export const Bid = Schema.Struct({ playerId: PlayerId, amount: Schema.NullOr(Amount) });
export type Bid = typeof Bid.Type;

export const Wager = Schema.Struct({ playerId: PlayerId, wager: Amount });
export type Wager = typeof Wager.Type;

export const FinalResponse = Schema.Struct({ playerId: PlayerId, response: Schema.String });
export type FinalResponse = typeof FinalResponse.Type;

/** A judged final answer: what was written, what was risked, and the host's call. */
export const Verdict = Schema.Struct({
  playerId: PlayerId,
  response: Schema.String,
  wager: Amount,
  correct: Schema.Boolean,
});
export type Verdict = typeof Verdict.Type;

export const FinalResult = Schema.Struct({
  theme: Schema.String,
  question: Schema.String,
  answer: AnswerText,
  verdicts: Schema.Array(Verdict),
});
export type FinalResult = typeof FinalResult.Type;

const Attempts = Schema.Array(Attempt);
const Lockouts = Schema.Array(Lockout);
const Wagers = Schema.Array(Wager);
const Responses = Schema.Array(FinalResponse);

export const BoardState = Schema.TaggedUnion({
  Setup: { set: QuestionSet },
  Picking: { table: Table },
  Gifting: { table: Table, cell: Cell },
  Bidding: { table: Table, cell: Cell, bids: Schema.Array(Bid), closesAt: Schema.Number },
  Reading: { table: Table, cell: Cell, opensAt: Schema.Number, lockouts: Lockouts },
  Buzzing: {
    table: Table,
    cell: Cell,
    closesAt: Schema.Number,
    lockouts: Lockouts,
    attempts: Attempts,
  },
  Answering: {
    table: Table,
    cell: Cell,
    responderId: PlayerId,
    stake: Amount,
    solo: Schema.Boolean,
    attempts: Attempts,
  },
  Unanswered: { table: Table, cell: Cell, attempts: Attempts },
  // `heldUntil`: the answer stays up until then before a plain Continue goes (absent in games
  // saved before answers were held).
  Revealed: {
    table: Table,
    cell: Cell,
    attempts: Attempts,
    heldUntil: Schema.optional(Schema.Number),
  },
  FinalWagers: {
    table: Table,
    finalists: Schema.Array(PlayerId),
    wagers: Wagers,
    closesAt: Schema.Number,
  },
  FinalAnswers: {
    table: Table,
    finalists: Schema.Array(PlayerId),
    wagers: Wagers,
    responses: Responses,
    closesAt: Schema.Number,
  },
  FinalJudging: {
    table: Table,
    finalists: Schema.Array(PlayerId),
    wagers: Wagers,
    responses: Responses,
    verdicts: Schema.Array(Verdict),
  },
  GameOver: {
    set: QuestionSet,
    hostId: PlayerId,
    standings: Schema.Array(Standing),
    final: Schema.NullOr(FinalResult),
    log: Log,
  },
});
export type BoardState = typeof BoardState.Type;
export type Setup = typeof BoardState.cases.Setup.Type;
export type Picking = typeof BoardState.cases.Picking.Type;
export type Gifting = typeof BoardState.cases.Gifting.Type;
export type Bidding = typeof BoardState.cases.Bidding.Type;
export type Reading = typeof BoardState.cases.Reading.Type;
export type Buzzing = typeof BoardState.cases.Buzzing.Type;
export type Answering = typeof BoardState.cases.Answering.Type;
export type Unanswered = typeof BoardState.cases.Unanswered.Type;
export type Revealed = typeof BoardState.cases.Revealed.Type;
export type FinalWagers = typeof BoardState.cases.FinalWagers.Type;
export type FinalAnswers = typeof BoardState.cases.FinalAnswers.Type;
export type FinalJudging = typeof BoardState.cases.FinalJudging.Type;
export type GameOver = typeof BoardState.cases.GameOver.Type;

/** Every phase with a question on the board. */
export type OnCell = Gifting | Bidding | Reading | Buzzing | Answering | Unanswered | Revealed;
