import { Schema } from "effect";
import { PlayerId } from "@partyround/game-core";
import { DeckSummary, DeckWord } from "./deck";
import { Award, ClueStage, Standing } from "./state";

export const SignalEvent = Schema.TaggedUnion({
  DeckPicked: { deck: DeckSummary },
  CyclesSet: { cycles: Schema.Number },
  GameBegan: { totalRounds: Schema.Number },
  RoundStarted: { round: Schema.Number, senderId: PlayerId, deadline: Schema.Number },
  SendMissed: { round: Schema.Number },
  ClueRevealed: { round: Schema.Number, shown: ClueStage, clue: DeckWord },
  Locked: { playerId: PlayerId, afterClue: ClueStage },
  RoundEnded: { round: Schema.Number, target: DeckWord, awards: Schema.Array(Award) },
  GameEnded: { standings: Schema.Array(Standing) },
  GameReset: {},
});
export type SignalEvent = typeof SignalEvent.Type;
