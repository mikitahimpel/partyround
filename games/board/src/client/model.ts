import { Data } from "effect";
import type { ImageRef } from "@partyround/schema";
import type { SetSummary, Special } from "../schema/question-set";
import type { Cell, RoundNumber } from "../schema/state";

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly isYou: boolean;
}

/** A contestant's score; `inControl` marks the player who picks next. */
export interface ScoreLine {
  readonly player: Person;
  readonly points: number;
  readonly inControl: boolean;
}

export interface Placing {
  readonly player: Person;
  readonly points: number;
  readonly rank: number;
}

/** Who this phone belongs to in the game. */
export type Role = "host" | "contestant" | "watcher";

export interface GridCell {
  readonly cell: Cell;
  readonly value: number;
  readonly played: boolean;
}

export interface GridTheme {
  readonly title: string;
  readonly cells: ReadonlyArray<GridCell>;
}

export interface Grid {
  readonly round: RoundNumber;
  readonly themes: ReadonlyArray<GridTheme>;
}

export interface Intro {
  readonly theme: string;
  readonly value: number;
  readonly special: Special | null;
}

export interface Prompt extends Intro {
  readonly question: string;
  readonly image: ImageRef | undefined;
}

/** An answer given to the question in play, and the points it moved. */
export interface AttemptLine {
  readonly player: Person;
  readonly points: number;
}

/** The viewer's buzzer. `lockedUntil` is set while an early press keeps them out. */
export type Buzzer = Data.TaggedEnum<{
  Off: {};
  Early: { readonly opensAt: number; readonly lockedUntil: number | null };
  Ready: { readonly closesAt: number; readonly lockedUntil: number | null };
  Spent: {};
  Answering: {};
}>;
export const Buzzer = Data.taggedEnum<Buzzer>();

/** Where the question in play stands. */
export type Stage = Data.TaggedEnum<{
  Reading: { readonly opensAt: number };
  Open: { readonly closesAt: number };
  Answering: { readonly responder: Person; readonly stake: number; readonly solo: boolean };
  Unanswered: {};
  /** `heldUntil`: the answer stays up until then before the host's plain Continue goes. */
  Revealed: { readonly heldUntil: number | undefined };
}>;
export const Stage = Data.taggedEnum<Stage>();

export interface FinalPrompt {
  readonly theme: string;
  readonly question: string;
  readonly image: ImageRef | undefined;
}

export interface OwnSubmission {
  readonly wager: number;
  readonly response: string | null;
}

export interface VerdictLine {
  readonly player: Person;
  readonly response: string;
  readonly wager: number;
  readonly correct: boolean;
}

export interface Upcoming {
  readonly player: Person;
  readonly response: string;
  readonly wager: number;
}

export interface FinalRecord {
  readonly theme: string;
  readonly question: string;
  readonly answer: string;
  readonly verdicts: ReadonlyArray<VerdictLine>;
}

/** Everything a phone shows, with what this viewer may do right now. */
export type BoardModel = Data.TaggedEnum<{
  Setup: { readonly set: SetSummary; readonly isHost: boolean };
  Picking: {
    readonly grid: Grid;
    readonly scores: ReadonlyArray<ScoreLine>;
    readonly chooser: Person;
    readonly role: Role;
    readonly canPick: boolean;
    readonly canEndRound: boolean;
  };
  Gifting: {
    readonly intro: Intro;
    readonly scores: ReadonlyArray<ScoreLine>;
    readonly chooser: Person;
    readonly role: Role;
    readonly canGift: boolean;
    readonly recipients: ReadonlyArray<Person>;
  };
  Bidding: {
    readonly intro: Intro;
    readonly scores: ReadonlyArray<ScoreLine>;
    readonly role: Role;
    readonly closesAt: number;
    readonly bidders: ReadonlyArray<Person>;
    readonly waiting: ReadonlyArray<Person>;
    readonly ownBid: { readonly amount: number | null } | null;
    readonly canBid: boolean;
    readonly minBid: number;
    readonly maxBid: number;
  };
  Question: {
    readonly prompt: Prompt;
    readonly stage: Stage;
    readonly scores: ReadonlyArray<ScoreLine>;
    readonly role: Role;
    readonly answer: string | null;
    readonly attempts: ReadonlyArray<AttemptLine>;
    readonly buzzer: Buzzer;
    readonly canJudge: boolean;
    readonly canReveal: boolean;
    readonly canContinue: boolean;
  };
  FinalWager: {
    readonly theme: string;
    readonly scores: ReadonlyArray<ScoreLine>;
    readonly role: Role;
    readonly finalists: ReadonlyArray<Person>;
    readonly wagered: ReadonlyArray<Person>;
    readonly own: OwnSubmission | null;
    readonly canWager: boolean;
    readonly maxWager: number;
    readonly closesAt: number;
  };
  FinalAnswer: {
    readonly prompt: FinalPrompt;
    readonly scores: ReadonlyArray<ScoreLine>;
    readonly role: Role;
    readonly finalists: ReadonlyArray<Person>;
    readonly answered: ReadonlyArray<Person>;
    readonly own: OwnSubmission | null;
    readonly canAnswer: boolean;
    readonly answer: string | null;
    readonly closesAt: number;
  };
  FinalJudging: {
    readonly prompt: FinalPrompt;
    readonly scores: ReadonlyArray<ScoreLine>;
    readonly role: Role;
    readonly verdicts: ReadonlyArray<VerdictLine>;
    readonly pending: ReadonlyArray<Person>;
    readonly upcoming: Upcoming | null;
    readonly own: OwnSubmission | null;
    readonly answer: string | null;
    readonly canJudge: boolean;
  };
  Finished: {
    readonly set: SetSummary;
    readonly standings: ReadonlyArray<Placing>;
    /** Everyone sharing first place: one winner, or a tie. */
    readonly winners: ReadonlyArray<Person>;
    readonly final: FinalRecord | null;
    readonly isHost: boolean;
  };
}>;
export const BoardModel = Data.taggedEnum<BoardModel>();
