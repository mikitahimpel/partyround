import { Data } from "effect";
import type {
  AttemptLine,
  BoardModel,
  Buzzer,
  Person,
  Prompt,
  Role,
  ScoreLine,
  Stage,
} from "@partyround/game-board";

// The phone's view of a game without a host, as docs/board-hostless.md projects it. The engine
// (games/board) does not emit these yet; when its types land, this module re-exports them and
// the screens keep their props.

/** Who judges the game's answers: a person who presents, or nobody (typed and checked). */
export type HostMode = "person" | "none";

/** The windows the spec sets; the engine's constants replace them. */
export const ANSWER_WINDOW_MS = 20_000;
export const VOTE_WINDOW_MS = 15_000;

/** How a verdict was reached: an exact match, the AI judge, or the table's vote. */
export type VerdictSource = "match" | "ai" | "vote";

export interface Tally {
  readonly accept: number;
  readonly reject: number;
}

export interface Verdict {
  readonly player: Person;
  readonly response: string;
  readonly correct: boolean;
  /** The points the verdict moved, signed. */
  readonly points: number;
  readonly by: VerdictSource;
  readonly tally: Tally | null;
}

/** Where a typed answer stands, after the buzzer chose who answers. */
export type HostlessStage = Data.TaggedEnum<{
  Typing: {
    readonly responder: Person;
    readonly stake: number;
    readonly solo: boolean;
    readonly closesAt: number;
  };
  Checking: { readonly responder: Person; readonly stake: number; readonly response: string };
  Voting: {
    readonly responder: Person;
    readonly stake: number;
    readonly response: string;
    readonly closesAt: number;
    readonly voters: number;
    readonly tally: Tally;
    /** The viewer's vote once cast; null before it, and for the responder. */
    readonly ownVote: boolean | null;
    readonly canVote: boolean;
  };
  Verdict: { readonly verdict: Verdict | null; readonly holdsUntil: number };
}>;
export const HostlessStage = Data.taggedEnum<HostlessStage>();

/** A question played without a host: the buzzer's stages, then the typed answer's. */
export interface HostlessQuestion {
  readonly _tag: "HostlessQuestion";
  readonly prompt: Prompt;
  readonly stage: Stage | HostlessStage;
  readonly scores: ReadonlyArray<ScoreLine>;
  readonly role: Role;
  /** The right answer: shown to voters and, once revealed, to everyone. */
  readonly answer: string | null;
  readonly attempts: ReadonlyArray<AttemptLine>;
  readonly buzzer: Buzzer;
  /** The room's creator plays, and keeps the room's powers in a menu. */
  readonly isCreator: boolean;
}

/** The setup screen, with the host setting the room's creator chooses before Begin. */
export type SetupWithHost = Extract<BoardModel, { readonly _tag: "Setup" }> & {
  readonly host?: HostMode;
};

/** Everything the Board screens render: the engine's model and the hostless question. */
export type BoardScreenModel = BoardModel | HostlessQuestion;

/** The hostless moves a phone sends; the engine's `BoardAction` gains them. */
export type HostlessAction =
  | { readonly _tag: "SubmitAnswer"; readonly text: string }
  | { readonly _tag: "Vote"; readonly accept: boolean }
  | { readonly _tag: "SetHost"; readonly host: HostMode };

export const hostlessActions = {
  submitAnswer: (text: string): HostlessAction => ({ _tag: "SubmitAnswer", text }),
  vote: (accept: boolean): HostlessAction => ({ _tag: "Vote", accept }),
  setHost: (host: HostMode): HostlessAction => ({ _tag: "SetHost", host }),
} as const;

const HOSTLESS_TAGS: ReadonlySet<string> = new Set(["SubmitAnswer", "Vote", "SetHost"]);

export const isHostlessAction = (action: { readonly _tag: string }): action is HostlessAction =>
  HOSTLESS_TAGS.has(action._tag);

/** A typed answer as sent: trimmed; an empty field sends nothing. */
export const typedAnswer = (text: string): string | null => {
  const trimmed = text.trim();
  return trimmed.length > 0 ? trimmed : null;
};
