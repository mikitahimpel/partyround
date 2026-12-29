import { Schema } from "effect";

/**
 * What the chat shows while a turn runs. A question comes back in about three seconds, so for
 * a while the assistant only types; a turn still running after that is writing a plan, which
 * takes up to about twenty, and the chat then walks through the steps of writing it.
 */
export const WritingProgress = Schema.TaggedUnion({
  Idle: {},
  Typing: {},
  Writing: { step: Schema.Number },
});
export type WritingProgress = typeof WritingProgress.Type;

// Each game names three steps of its own, then "Putting the pack together".
export const WRITING_STEP_COUNT = 4;
// Past this, a turn is writing a plan rather than asking a question.
export const WRITING_DELAY_MS = 4000;
// One step per stretch, holding on the last until the plan arrives.
export const WRITING_STEP_MS = 4000;

const { Typing, Writing } = WritingProgress.cases;

/** The progress a turn shows after running for `elapsedMs`. */
export const writingProgressAt = (elapsedMs: number): WritingProgress => {
  if (elapsedMs < WRITING_DELAY_MS) return Typing.make({});
  const step = Math.floor((elapsedMs - WRITING_DELAY_MS) / WRITING_STEP_MS);
  return Writing.make({ step: Math.min(step, WRITING_STEP_COUNT - 1) });
};

const stepOf = (progress: WritingProgress) => (progress._tag === "Writing" ? progress.step : -1);

export const sameProgress = (before: WritingProgress, after: WritingProgress) =>
  before._tag === after._tag && stepOf(before) === stepOf(after);
