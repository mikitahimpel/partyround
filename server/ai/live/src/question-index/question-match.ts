import type { ContentQuestion } from "@partyround/game-sdk";
import type { QuestionRepeat, RepeatReason } from "@partyround/server-ai-contract";

// Words this short are articles, prepositions and conjunctions ("the", "in", "над"), which say
// nothing about what a question asks.
const MIN_WORD_LENGTH = 4;
// Longer words every question uses: two questions sharing them share nothing.
const QUESTION_WORDS = new Set([
  "what",
  "which",
  "where",
  "when",
  "whose",
  "does",
  "this",
  "that",
  "with",
  "from",
  "какой",
  "какая",
  "какое",
  "какие",
  "каком",
  "какого",
  "который",
  "является",
  "называется",
  "этот",
  "этом",
]);
// Russian and English words change their endings ("столица", "столицы", "capitals"); their
// first letters are a cheap stem that still tells topics apart.
const STEM_LENGTH = 5;
// Two questions that share this much of their stems (Jaccard) ask the same thing in other words.
const SIMILAR_OVERLAP = 0.7;
// Fewer stems than this and overlap is chance: "Who wrote it?" shares little worth comparing.
const MIN_STEMS_TO_COMPARE = 3;
// An answer this short, or a bare number, comes up in unrelated questions ("Yes", "1969"), so
// two questions sharing it are not a repeat on that ground alone.
const MIN_SPECIFIC_ANSWER_LENGTH = 4;
const GENERIC_ANSWERS = new Set([
  "true",
  "false",
  "none",
  "both",
  "all of the above",
  "верно",
  "неверно",
  "правда",
  "ложь",
  "оба",
  "все",
  "ничего",
]);

/** Lower case, «ё» as «е», punctuation and spacing folded: how the index compares texts. */
export const normalizeText = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const stemsOf = (text: string): ReadonlySet<string> =>
  new Set(
    normalizeText(text)
      .split(" ")
      .filter((word) => word.length >= MIN_WORD_LENGTH && !QUESTION_WORDS.has(word))
      .map((word) => word.slice(0, STEM_LENGTH)),
  );

const overlap = (left: ReadonlySet<string>, right: ReadonlySet<string>): number => {
  const shared = [...left].filter((stem) => right.has(stem)).length;
  const union = left.size + right.size - shared;
  return union === 0 ? 0 : shared / union;
};

const isSpecificAnswer = (answerKey: string) =>
  answerKey.length >= MIN_SPECIFIC_ANSWER_LENGTH &&
  !/^[\d ]+$/.test(answerKey) &&
  !GENERIC_ANSWERS.has(answerKey);

/** A question as the check compares it. */
export interface KeyedQuestion {
  readonly question: string;
  readonly questionKey: string;
  readonly answerKey: string;
  readonly stems: ReadonlySet<string>;
}

export const keyQuestion = (question: ContentQuestion): KeyedQuestion => ({
  question: question.question,
  questionKey: normalizeText(question.question),
  answerKey: normalizeText(question.answer),
  stems: stemsOf(question.question),
});

const isSimilar = (left: KeyedQuestion, right: KeyedQuestion) =>
  Math.min(left.stems.size, right.stems.size) >= MIN_STEMS_TO_COMPARE &&
  overlap(left.stems, right.stems) >= SIMILAR_OVERLAP;

/** Why `candidate` repeats `known`, or undefined when it does not. */
export const repeatReason = (
  candidate: KeyedQuestion,
  known: KeyedQuestion,
): RepeatReason | undefined => {
  if (candidate.questionKey === known.questionKey) return "same-question";
  if (candidate.answerKey === known.answerKey && isSpecificAnswer(candidate.answerKey)) {
    return "same-answer";
  }
  if (isSimilar(candidate, known)) return "similar";
  return undefined;
};

const firstRepeat = (candidate: KeyedQuestion, known: ReadonlyArray<KeyedQuestion>) => {
  for (const entry of known) {
    const reason = repeatReason(candidate, entry);
    if (reason !== undefined) return { reason, repeats: entry.question };
  }
  return undefined;
};

/**
 * The candidates that repeat a known question or an earlier candidate of the same batch. A
 * candidate found clean stays clean: later ones are compared with it, never the other way.
 */
export const findRepeats = (
  known: ReadonlyArray<KeyedQuestion>,
  candidates: ReadonlyArray<ContentQuestion>,
): ReadonlyArray<QuestionRepeat> => {
  const accepted: Array<KeyedQuestion> = [];
  const repeats: Array<QuestionRepeat> = [];
  candidates.forEach((candidate, index) => {
    const keyed = keyQuestion(candidate);
    const found = firstRepeat(keyed, [...known, ...accepted]);
    if (found === undefined) accepted.push(keyed);
    else repeats.push({ index, ...found });
  });
  return repeats;
};
