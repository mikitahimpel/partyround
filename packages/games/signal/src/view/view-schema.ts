import { Schema } from "effect";
import { ImageRef, PlayerId } from "@partyround/game-core";
import { DeckSummary, DeckWord } from "../schema/deck";
import { Award, ClueStage, Lock, Score, Standing } from "../schema/state";

const Words = Schema.Array(DeckWord);

export const Viewer = Schema.TaggedUnion({
  Sender: { targetIndex: Schema.Number },
  Guesser: { lock: Schema.NullOr(Lock) },
  Watcher: {},
});
export type Viewer = typeof Viewer.Type;

export const PublicRound = Schema.Struct({
  number: Schema.Number,
  totalRounds: Schema.Number,
  senderId: PlayerId,
  candidates: Words,
  grid: Words,
});
export type PublicRound = typeof PublicRound.Type;

export const PendingLock = Schema.Struct({ playerId: PlayerId, afterClue: ClueStage });
export type PendingLock = typeof PendingLock.Type;

const Scores = Schema.Array(Score);

export const SignalView = Schema.TaggedUnion({
  Choosing: { deck: DeckSummary, cycles: Schema.Number },
  Sending: { round: PublicRound, scores: Scores, deadline: Schema.Number, viewer: Viewer },
  Revealing: {
    round: PublicRound,
    scores: Scores,
    clues: Words,
    shown: ClueStage,
    locks: Schema.Array(PendingLock),
    nextClueAt: Schema.Number,
    viewer: Viewer,
  },
  RoundOver: {
    round: PublicRound,
    scores: Scores,
    targetIndex: Schema.Number,
    targetImage: Schema.optional(ImageRef),
    clues: Words,
    locks: Schema.Array(Lock),
    awards: Schema.Array(Award),
  },
  GameOver: { deck: DeckSummary, standings: Schema.Array(Standing) },
});
export type SignalView = typeof SignalView.Type;
