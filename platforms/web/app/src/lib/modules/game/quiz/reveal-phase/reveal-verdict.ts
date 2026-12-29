import type { QuizModel, SideOutcome } from "@partyround/game-quiz";

/** How the viewer did, as the reveal's headline says it. */
export type Verdict =
  | { readonly _tag: "Right"; readonly points: number; readonly asTeam: boolean }
  | { readonly _tag: "Wrong"; readonly asTeam: boolean }
  | { readonly _tag: "NoAnswer" }
  | { readonly _tag: "Watching" };

export const verdictOf = (outcome: SideOutcome | undefined): Verdict => {
  if (outcome === undefined) return { _tag: "Watching" };
  if (!outcome.answered) return { _tag: "NoAnswer" };
  if (outcome.isCorrect) return { _tag: "Right", points: outcome.points, asTeam: outcome.isTeam };
  return { _tag: "Wrong", asTeam: outcome.isTeam };
};

/** Where the host's step leads from a shown answer. */
export type NextStep = "question" | "results" | "board";

export const nextStepOf = (model: QuizModel): NextStep => {
  if (model.board !== undefined) return "board";
  return model.questionIndex + 1 < model.questions.length ? "question" : "results";
};
