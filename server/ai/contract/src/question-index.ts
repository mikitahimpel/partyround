import { Context, type Effect } from "effect";
import type { ContentQuestion } from "@partyround/game-sdk";

/** Whose questions count: an owner's library and games, and one room's games when given. */
export type QuestionScope = {
  readonly ownerId: string;
  readonly roomId?: string | undefined;
};

/** How a question came to the index. */
export type QuestionSource = "pack" | "played" | "generated";

export type RepeatReason = "same-question" | "same-answer" | "similar";

/** A candidate that repeats a question already met, or an earlier candidate of the same batch. */
export type QuestionRepeat = {
  /** The candidate's position in the batch that was checked. */
  readonly index: number;
  readonly reason: RepeatReason;
  /** The question it repeats, as it was first written. */
  readonly repeats: string;
};

/** What a generator prompt is told to stay away from: recent themes and answers, newest first. */
export type AvoidList = {
  readonly themes: ReadonlyArray<string>;
  readonly answers: ReadonlyArray<string>;
};

export const EMPTY_AVOID_LIST: AvoidList = { themes: [], answers: [] };

/**
 * The questions a group has met. The check is best-effort: a storage failure is logged and
 * reads as an empty index, so generating or saving a pack never fails because of it.
 */
export type QuestionIndexShape = {
  readonly record: (
    scope: QuestionScope,
    questions: ReadonlyArray<ContentQuestion>,
    source: QuestionSource,
  ) => Effect.Effect<void>;
  readonly repeats: (
    scope: QuestionScope,
    candidates: ReadonlyArray<ContentQuestion>,
  ) => Effect.Effect<ReadonlyArray<QuestionRepeat>>;
  readonly avoidList: (scope: QuestionScope) => Effect.Effect<AvoidList>;
};

export class QuestionIndex extends Context.Service<QuestionIndex, QuestionIndexShape>()(
  "QuestionIndex",
) {}
