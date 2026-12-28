import { Data } from "effect";
import type { DeckSummary } from "../schema/deck";
import type { ClueStage } from "../schema/state";

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly isYou: boolean;
}

export interface ScoreLine {
  readonly player: Person;
  readonly points: number;
}

export interface Placing extends ScoreLine {
  readonly rank: number;
}

export interface RoundInfo {
  readonly number: number;
  readonly totalRounds: number;
  readonly sender: Person;
  readonly candidates: ReadonlyArray<string>;
  readonly grid: ReadonlyArray<string>;
  readonly scores: ReadonlyArray<ScoreLine>;
}

export interface LockMark {
  readonly player: Person;
  readonly afterClue: ClueStage;
}

export interface RevealedLock extends LockMark {
  readonly candidateIndex: number;
  readonly correct: boolean;
}

export interface OwnLock {
  readonly candidateIndex: number;
  readonly afterClue: ClueStage;
}

export type SignalRole = Data.TaggedEnum<{
  Sender: { readonly targetIndex: number };
  Guesser: { readonly lock: OwnLock | null };
  Watcher: {};
}>;
export const SignalRole = Data.taggedEnum<SignalRole>();

export type SignalModel = Data.TaggedEnum<{
  Setup: { readonly deck: DeckSummary; readonly cycles: number };
  Sending: {
    readonly round: RoundInfo;
    readonly deadline: number;
    readonly role: SignalRole;
  };
  Revealing: {
    readonly round: RoundInfo;
    readonly clues: ReadonlyArray<string>;
    readonly shown: ClueStage;
    readonly nextClueAt: number;
    readonly locks: ReadonlyArray<LockMark>;
    readonly role: SignalRole;
  };
  RoundOver: {
    readonly round: RoundInfo;
    readonly targetIndex: number;
    readonly clues: ReadonlyArray<string>;
    readonly locks: ReadonlyArray<RevealedLock>;
    readonly awards: ReadonlyArray<ScoreLine>;
  };
  Finished: { readonly deck: DeckSummary; readonly standings: ReadonlyArray<Placing> };
}>;
export const SignalModel = Data.taggedEnum<SignalModel>();
