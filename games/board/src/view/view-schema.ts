import { Schema } from "effect";
import { PlayerId } from "@partyround/game-sdk";
import { ImageRef } from "@partyround/schema";
import { SetLocale, SetSummary, Special } from "../schema/question-set";
import {
  Attempt,
  Cell,
  FinalResult,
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

/** A cell already shown, as anyone may look back at it: the question, its answer, who tried. */
export const ReviewCell = Schema.Struct({
  round: RoundNumber,
  theme: Schema.String,
  value: Schema.Int,
  question: Schema.String,
  image: Schema.optional(ImageRef),
  answer: Schema.String,
  attempts: Schema.Array(Attempt),
});
export type ReviewCell = typeof ReviewCell.Type;

// Every cell shown so far in the game, in the order played.
const review = { review: Schema.optional(Schema.Array(ReviewCell)) };

const Scores = Schema.Array(Score);
const Attempts = Schema.Array(Attempt);
const Lockouts = Schema.Array(Lockout);
const Finalists = Schema.Array(PlayerId);

// The set's language, so the big screen speaks the language its questions are written in.
const spoken = { language: SetLocale };

// What every moment on the board shares.
const onBoard = {
  ...spoken,
  board: PublicBoard,
  scores: Scores,
  hostId: PlayerId,
  chooserId: PlayerId,
  ...review,
};

// `answer` is present only in the host's view until the question is revealed.
const hostAnswer = { answer: Schema.optional(Schema.String) };

export const BoardView = Schema.TaggedUnion({
  Setup: { set: SetSummary },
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
  Unanswered: { ...onBoard, prompt: Prompt, attempts: Attempts, ...hostAnswer },
  Revealed: {
    ...onBoard,
    prompt: Prompt,
    answer: Schema.String,
    attempts: Attempts,
    heldUntil: Schema.optional(Schema.Number),
  },
  FinalWagers: {
    ...spoken,
    ...review,
    scores: Scores,
    hostId: PlayerId,
    intro: FinalIntro,
    finalists: Finalists,
    wagered: Finalists,
    own: Schema.optional(Submission),
    closesAt: Schema.Number,
  },
  FinalAnswers: {
    ...spoken,
    ...review,
    scores: Scores,
    hostId: PlayerId,
    prompt: FinalPrompt,
    finalists: Finalists,
    answered: Finalists,
    own: Schema.optional(Submission),
    closesAt: Schema.Number,
    ...hostAnswer,
  },
  FinalJudging: {
    ...spoken,
    ...review,
    scores: Scores,
    hostId: PlayerId,
    prompt: FinalPrompt,
    finalists: Finalists,
    verdicts: Schema.Array(Verdict),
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
    ...review,
  },
});
export type BoardView = typeof BoardView.Type;
