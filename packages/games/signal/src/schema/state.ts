import { Schema } from "effect";
import { PlayerId } from "@partyround/game-core";
import { CANDIDATES_PER_ROUND, CLUES_PER_ROUND, GRID_SIZE } from "../rules";
import { Cycles } from "./config";
import { Deck, DeckWord } from "./deck";

const Points = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
const RoundNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));

export const CandidateIndex = Schema.Int.check(
  Schema.isBetween({ minimum: 0, maximum: CANDIDATES_PER_ROUND - 1 }),
);
export const GridIndex = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: GRID_SIZE - 1 }));

export const ClueStage = Schema.Literals([1, 2, 3]);
export type ClueStage = typeof ClueStage.Type;

export const Score = Schema.Struct({ playerId: PlayerId, points: Points });
export type Score = typeof Score.Type;

export const Standing = Schema.Struct({ playerId: PlayerId, points: Points, rank: RoundNumber });
export type Standing = typeof Standing.Type;

export const Table = Schema.Struct({
  deck: Deck,
  order: Schema.Array(PlayerId),
  cycles: Cycles,
  scores: Schema.Array(Score),
});
export type Table = typeof Table.Type;

export const Round = Schema.Struct({
  number: RoundNumber,
  senderId: PlayerId,
  candidates: Schema.Array(DeckWord).check(
    Schema.isBetweenLength(CANDIDATES_PER_ROUND, CANDIDATES_PER_ROUND),
  ),
  targetIndex: CandidateIndex,
  grid: Schema.Array(DeckWord).check(Schema.isBetweenLength(GRID_SIZE, GRID_SIZE)),
});
export type Round = typeof Round.Type;

export const Lock = Schema.Struct({
  playerId: PlayerId,
  candidateIndex: CandidateIndex,
  afterClue: ClueStage,
  correct: Schema.Boolean,
});
export type Lock = typeof Lock.Type;

export const Award = Schema.Struct({ playerId: PlayerId, points: Points });
export type Award = typeof Award.Type;

export const Clues = Schema.Array(DeckWord).check(Schema.isMaxLength(CLUES_PER_ROUND));
const PlannedClues = Schema.Array(DeckWord).check(
  Schema.isBetweenLength(CLUES_PER_ROUND, CLUES_PER_ROUND),
);

export const SignalState = Schema.TaggedUnion({
  Choosing: { deck: Deck, cycles: Cycles },
  Sending: { table: Table, round: Round, deadline: Schema.Number },
  Revealing: {
    table: Table,
    round: Round,
    clues: PlannedClues,
    shown: ClueStage,
    locks: Schema.Array(Lock),
    nextClueAt: Schema.Number,
  },
  RoundOver: {
    table: Table,
    round: Round,
    clues: Clues,
    locks: Schema.Array(Lock),
    awards: Schema.Array(Award),
  },
  GameOver: { deck: Deck, cycles: Cycles, standings: Schema.Array(Standing) },
});
export type SignalState = typeof SignalState.Type;
export type Choosing = typeof SignalState.cases.Choosing.Type;
export type Sending = typeof SignalState.cases.Sending.Type;
export type Revealing = typeof SignalState.cases.Revealing.Type;
export type RoundOver = typeof SignalState.cases.RoundOver.Type;
export type GameOver = typeof SignalState.cases.GameOver.Type;
