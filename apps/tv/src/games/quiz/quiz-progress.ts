import type { QuizView } from "@partyround/game-quiz";

type Answering = Extract<QuizView, { readonly _tag: "Answering" }>;

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"] as const;

export function optionKey(position: number): string {
  return OPTION_KEYS[position] ?? String(position + 1);
}

export function currentQuestion(view: Answering) {
  return view.questions[view.index];
}

export function answeredPlayerIds(view: Answering): ReadonlySet<string> {
  const question = currentQuestion(view);
  const answers = view.answers.filter((answer) => answer.questionId === question?.id);
  return new Set(answers.map((answer) => answer.userId));
}
