import { Schema } from "effect";
import { Cycles } from "./config";
import { Deck } from "./deck";
import { CandidateIndex, ClueStage, GridIndex } from "./state";

const RoundNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));

export const SignalAction = Schema.TaggedUnion({
  PickDeck: { deck: Deck },
  SetCycles: { cycles: Cycles },
  Begin: {},
  SendClues: { picks: Schema.Tuple([GridIndex, GridIndex, GridIndex]) },
  Lock: { candidateIndex: CandidateIndex },
  NextRound: {},
  PlayAgain: {},
  SendTimedOut: { round: RoundNumber },
  ClueTimedOut: { round: RoundNumber, shown: ClueStage },
});
export type SignalAction = typeof SignalAction.Type;
export type SendClues = typeof SignalAction.cases.SendClues.Type;
export type ClueTimedOut = typeof SignalAction.cases.ClueTimedOut.Type;
