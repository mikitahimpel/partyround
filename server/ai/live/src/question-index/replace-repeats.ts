import { Effect } from "effect";
import type { ContentQuestion } from "@partyround/game-sdk";
import type { QuizQuestion } from "@partyround/schema";
import type { AvoidList, QuestionIndexShape, QuestionScope } from "@partyround/server-ai-contract";

// Each round asks the model once more for the repeated questions only; what still repeats after
// the last round is left out, so a quiz comes back shorter rather than repeating itself.
export const MAX_REPLACEMENT_ROUNDS = 2;

// The first right option's label, or the first accepted spelling of a typed answer.
const answerOf = (question: QuizQuestion): string => {
  if (question.controlType === "text-input") return question.correctAnswers[0] ?? "";
  return question.options
    .filter((option) => question.correctAnswers.includes(option.id))
    .map((option) => option.label)
    .join(", ");
};

export const contentOfQuiz = (question: QuizQuestion): ContentQuestion => ({
  question: question.question,
  answer: answerOf(question),
  theme: question.category,
});

const withAnswers = (avoid: AvoidList, questions: ReadonlyArray<QuizQuestion>): AvoidList => ({
  ...avoid,
  answers: [...questions.map(answerOf), ...avoid.answers],
});

/** Asks for `count` new questions, steering clear of `avoid`. */
export type Regenerate<E, R> = (
  count: number,
  avoid: AvoidList,
) => Effect.Effect<ReadonlyArray<QuizQuestion>, E, R>;

// A second call may hand out ids the first one used; a quiz needs each id once.
const uniqueIds = (questions: ReadonlyArray<QuizQuestion>) => {
  const seen = new Set<string>();
  return questions.map((question, position) => {
    const id = seen.has(question.id) ? `${question.id}-${position + 1}` : question.id;
    seen.add(id);
    return id === question.id ? question : { ...question, id };
  });
};

// Fresh questions take the repeated ones' places; places the model left unfilled drop out.
const fillPlaces = (
  questions: ReadonlyArray<QuizQuestion>,
  places: ReadonlySet<number>,
  fresh: ReadonlyArray<QuizQuestion>,
) => {
  const queue = [...fresh];
  const filled = questions.flatMap((question, index) => {
    if (!places.has(index)) return [question];
    const next = queue.shift();
    return next === undefined ? [] : [next];
  });
  return uniqueIds(filled);
};

/**
 * The quiz with every repeat of the index (or of itself) replaced. Nothing is asked of the model
 * when nothing repeats, which is the usual case.
 */
export const replaceRepeats = Effect.fnUntraced(function* <E, R>(
  index: QuestionIndexShape,
  scope: QuestionScope,
  avoid: AvoidList,
  questions: ReadonlyArray<QuizQuestion>,
  regenerate: Regenerate<E, R>,
  // Whether there is still time for another model call; without it the repeats are left out.
  mayRegenerate: Effect.Effect<boolean> = Effect.succeed(true),
) {
  let current = questions;
  for (let round = 0; round <= MAX_REPLACEMENT_ROUNDS; round++) {
    const repeats = yield* index.repeats(scope, current.map(contentOfQuiz));
    if (repeats.length === 0) return current;
    const places = new Set(repeats.map((repeat) => repeat.index));
    const inTime = yield* mayRegenerate;
    if (round === MAX_REPLACEMENT_ROUNDS || !inTime) {
      return current.filter((_question, position) => !places.has(position));
    }
    const fresh = yield* regenerate(places.size, withAnswers(avoid, current));
    current = fillPlaces(current, places, fresh);
  }
  return current;
});
