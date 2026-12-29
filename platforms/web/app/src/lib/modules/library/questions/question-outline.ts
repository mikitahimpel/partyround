import { boardColumns, pointsOf, stageOf, type PackQuestion } from "@partyround/game-quiz";

/** A question as the spoiler-free view lists it: what players see, with the answer kept apart. */
export interface OutlineQuestion {
  readonly id: string;
  /** The question's place in the pack, counted from one, as the editor numbers it. */
  readonly number: number;
  readonly text: string;
  readonly image: PackQuestion["image"];
  readonly options: PackQuestion["options"];
  readonly points: number;
  readonly answer: OutlineAnswer;
}

/** What the host may open for one question: the correct labels and the explanation. */
export interface OutlineAnswer {
  readonly correct: ReadonlyArray<string>;
  /** Option ids to mark once the answer is open; empty for a typed question. */
  readonly correctOptionIds: ReadonlyArray<string>;
  readonly explanation: string | undefined;
}

export interface OutlineTheme {
  /** Undefined holds the questions that name no theme. */
  readonly theme: string | undefined;
  readonly questions: ReadonlyArray<OutlineQuestion>;
}

export interface OutlineRound {
  readonly round: number;
  readonly themes: ReadonlyArray<OutlineTheme>;
}

const answerOf = (question: PackQuestion): OutlineAnswer => {
  const explanation = question.explanation;
  if (question.controlType === "text-input") {
    return { correct: question.correctAnswers, correctOptionIds: [], explanation };
  }
  const correctOptions = question.options.filter((option) =>
    question.correctAnswers.includes(option.id),
  );
  return {
    correct: correctOptions.map((option) => option.label),
    correctOptionIds: correctOptions.map((option) => option.id),
    explanation,
  };
};

const outlineQuestion = (question: PackQuestion, index: number): OutlineQuestion => ({
  id: question.id,
  number: index + 1,
  text: question.question,
  image: question.image,
  options: question.options,
  points: pointsOf(question),
  answer: answerOf(question),
});

const roundsOf = (questions: ReadonlyArray<PackQuestion>) =>
  [...new Set(questions.map(stageOf))].sort((left, right) => left - right);

const themesOf = (
  questions: ReadonlyArray<PackQuestion>,
  entries: ReadonlyMap<PackQuestion, OutlineQuestion>,
): ReadonlyArray<OutlineTheme> =>
  boardColumns(questions).map((column) => ({
    theme: column.category,
    questions: column.questions.flatMap((question) => entries.get(question) ?? []),
  }));

/**
 * A quiz pack laid out the way it plays: round by round, then theme by theme as on the board,
 * cheapest question first.
 */
export const outlineOf = (questions: ReadonlyArray<PackQuestion>): ReadonlyArray<OutlineRound> => {
  const entries = new Map(
    questions.map((question, index) => [question, outlineQuestion(question, index)]),
  );
  return roundsOf(questions).map((round) => ({
    round,
    themes: themesOf(
      questions.filter((question) => stageOf(question) === round),
      entries,
    ),
  }));
};
