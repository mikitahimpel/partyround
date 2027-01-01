import { Schema } from "effect";
import { PlayerId } from "@partyround/game-sdk";
import { ImageRef } from "@partyround/schema";
import { SetLocale, SetSummary, Special } from "../schema/question-set";
import {
  AnswerVerdict,
  Attempt,
  Cell,
  FinalResult,
  HostMode,
  Lockout,
  RoundNumber,
  Score,
  Standing,
  Verdict,
} from "../schema/state";

export const PublicCell = Schema.Struct({ value: Schema.Int, played: Schema.Boolean });
export type PublicCell = typeof PublicCell.Type;

export const PublicTheme = Schema.Struct({ title: Schema.String, cells: Schema.Array(PublicCell) });
export type PublicTheme = typeof PublicTheme.Type;

/** The board as everyone sees it: themes and values, never a question before it is picked. */
export const PublicBoard = Schema.Struct({ round: RoundNumber, themes: Schema.Array(PublicTheme) });
export type PublicBoard = typeof PublicBoard.Type;

/** A picked cell before its question is shown: a gift or a bid announces only its theme. */
export const CellIntro = Schema.Struct({
  cell: Cell,
  theme: Schema.String,
  value: Schema.Int,
  special: Schema.NullOr(Special),
});
export type CellIntro = typeof CellIntro.Type;

/** The question in play, as read out. */
export const Prompt = Schema.Struct({
  ...CellIntro.fields,
  question: Schema.String,
  image: Schema.optional(ImageRef),
});
export type Prompt = typeof Prompt.Type;

/** A player's own sealed bid; `amount` is null for a pass. Nobody else sees it. */
export const OwnBid = Schema.Struct({ amount: Schema.NullOr(Schema.Int) });
export type OwnBid = typeof OwnBid.Type;

export const FinalIntro = Schema.Struct({ theme: Schema.String });
export type FinalIntro = typeof FinalIntro.Type;

export const FinalPrompt = Schema.Struct({
  theme: Schema.String,
  question: Schema.String,
  image: Schema.optional(ImageRef),
});
export type FinalPrompt = typeof FinalPrompt.Type;

/** A finalist's own wager and answer, shown only to them and to the host who judges them. */
export const Submission = Schema.Struct({
  playerId: PlayerId,
  wager: Schema.Int,
  response: Schema.optional(Schema.String),
});
export type Submission = typeof Submission.Type;

const Scores = Schema.Array(Score);
const Attempts = Schema.Array(Attempt);
const Lockouts = Schema.Array(Lockout);
const Finalists = Schema.Array(PlayerId);

// The set's language, so the big screen speaks the language its questions are written in.
const spoken = { language: SetLocale };

// What every moment on the board shares. `hosted` is false when nobody presents: the creator
// plays, answers are typed and checked, and no phone sees an answer before it is revealed.
const onBoard = {
  ...spoken,
  board: PublicBoard,
  scores: Scores,
  hostId: PlayerId,
  hosted: Schema.Boolean,
  chooserId: PlayerId,
};

// The typed-answer phases of a game without a host share these.
const typedAnswer = {
  ...onBoard,
  prompt: Prompt,
  responderId: PlayerId,
  stake: Schema.Int,
  solo: Schema.Boolean,
  attempts: Attempts,
};

/**
 * A final answer put to the vote: everyone sees whose and what; a voter also sees the right
 * answer, and the finalist whose answer it is sees only the count.
 */
export const FinalBallotView = Schema.Struct({
  playerId: PlayerId,
  response: Schema.String,
  voters: Finalists,
  voted: Finalists,
  closesAt: Schema.Number,
  answer: Schema.optional(Schema.String),
});
export type FinalBallotView = typeof FinalBallotView.Type;

// `answer` is present only in the host's view until the question is revealed.
const hostAnswer = { answer: Schema.optional(Schema.String) };

export const BoardView = Schema.TaggedUnion({
  Setup: { set: SetSummary, host: HostMode },
  Picking: onBoard,
  Gifting: { ...onBoard, intro: CellIntro },
  Bidding: {
    ...onBoard,
    intro: CellIntro,
    bidders: Schema.Array(PlayerId),
    ownBid: Schema.optional(OwnBid),
    closesAt: Schema.Number,
  },
  Reading: {
    ...onBoard,
    prompt: Prompt,
    opensAt: Schema.Number,
    lockouts: Lockouts,
    ...hostAnswer,
  },
  Buzzing: {
    ...onBoard,
    prompt: Prompt,
    closesAt: Schema.Number,
    lockouts: Lockouts,
    attempts: Attempts,
    ...hostAnswer,
  },
  Answering: {
    ...onBoard,
    prompt: Prompt,
    responderId: PlayerId,
    stake: Schema.Int,
    solo: Schema.Boolean,
    attempts: Attempts,
    ...hostAnswer,
  },
  // A game without a host. Only the responder types; the response is public once sent.
  Typing: { ...typedAnswer, closesAt: Schema.Number },
  Checking: { ...typedAnswer, response: Schema.String },
  // `answer` goes to the voters only, so they judge against it; the responder sees the count.
  Voting: {
    ...typedAnswer,
    response: Schema.String,
    voters: Schema.Array(PlayerId),
    voted: Schema.Array(PlayerId),
    closesAt: Schema.Number,
    answer: Schema.optional(Schema.String),
  },
  Unanswered: { ...onBoard, prompt: Prompt, attempts: Attempts, ...hostAnswer },
  Revealed: {
    ...onBoard,
    prompt: Prompt,
    answer: Schema.String,
    attempts: Attempts,
    verdict: Schema.optional(AnswerVerdict),
    holdsUntil: Schema.optional(Schema.Number),
  },
  FinalWagers: {
    ...spoken,
    scores: Scores,
    hostId: PlayerId,
    hosted: Schema.Boolean,
    intro: FinalIntro,
    finalists: Finalists,
    wagered: Finalists,
    own: Schema.optional(Submission),
    closesAt: Schema.Number,
  },
  FinalAnswers: {
    ...spoken,
    scores: Scores,
    hostId: PlayerId,
    hosted: Schema.Boolean,
    prompt: FinalPrompt,
    finalists: Finalists,
    answered: Finalists,
    own: Schema.optional(Submission),
    closesAt: Schema.Number,
    ...hostAnswer,
  },
  FinalJudging: {
    ...spoken,
    scores: Scores,
    hostId: PlayerId,
    hosted: Schema.Boolean,
    prompt: FinalPrompt,
    finalists: Finalists,
    verdicts: Schema.Array(Verdict),
    // A game without a host: true while the AI judge looks at the answers, then the vote.
    checking: Schema.optional(Schema.Boolean),
    ballot: Schema.optional(FinalBallotView),
    // The host reads the next answer out; a finalist sees their own.
    upcoming: Schema.optional(Submission),
    own: Schema.optional(Submission),
    ...hostAnswer,
  },
  GameOver: {
    set: SetSummary,
    hostId: PlayerId,
    standings: Schema.Array(Standing),
    final: Schema.NullOr(FinalResult),
  },
});
export type BoardView = typeof BoardView.Type;
