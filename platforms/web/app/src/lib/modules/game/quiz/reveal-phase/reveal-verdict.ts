import { Data } from "effect";
import type { QuizModel, SideOutcome } from "@partyround/game-quiz";

/** How the viewer did, as the reveal's headline says it. */
export type Verdict = Data.TaggedEnum<{
  Right: { readonly points: number; readonly asTeam: boolean };
  Wrong: { readonly asTeam: boolean };
  NoAnswer: {};
  Watching: {};
}>;

export const Verdict = Data.taggedEnum<Verdict>();

export const verdictOf = (outcome: SideOutcome | undefined): Verdict => {
  if (outcome === undefined) return Verdict.Watching();
  if (!outcome.answered) return Verdict.NoAnswer();
  if (outcome.isCorrect) return Verdict.Right({ points: outcome.points, asTeam: outcome.isTeam });
  return Verdict.Wrong({ asTeam: outcome.isTeam });
};

/** Where the host's step leads from a shown answer. */
export type NextStep = "question" | "results" | "board";

export const nextStepOf = (model: QuizModel): NextStep => {
  if (model.board !== undefined) return "board";
  return model.questionIndex + 1 < model.questions.length ? "question" : "results";
};
