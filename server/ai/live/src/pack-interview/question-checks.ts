import { foldText } from "./plan-game";

/** A written question as the checks read it, whatever game it belongs to. */
export interface WrittenQuestion {
  readonly question: string;
  /** What counts as right: the correct options' labels, or the accepted spellings. */
  readonly answers: ReadonlyArray<string>;
  /** Every option a player chooses from; empty when players type or say the answer. */
  readonly options: ReadonlyArray<string>;
}

// Shorter answers ("Да", "Rome" inside "Romeo") match by accident too often to mean a giveaway.
const MIN_GIVEAWAY_LENGTH = 4;
// A finished question or prompt ends like a sentence; anything else was cut off mid-way.
const SENTENCE_END = /[?.!:…»"')]$/u;
// "Which country is the capital of …": asks for a country but describes it as a capital, the
// shape of a question turned inside out ("Какая страна является столицей Оттава?").
const COUNTRY_AS_CAPITAL = [
  /\b(which|what)\s+(country|nation|state)\s+is\s+(the\s+)?capital\b/iu,
  /(какая|какое|какой)\s+(страна|государство)\s+(является\s+)?столиц/iu,
];

const containsPhrase = (text: string, phrase: string) => {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, "u").test(text);
};

const named = (question: string, phrase: string) => {
  const folded = foldText(phrase);
  return folded.length >= MIN_GIVEAWAY_LENGTH && containsPhrase(question, folded);
};

// A choice question that names two of its options ("bigger or smaller?") asks players to pick
// between them, so naming the right one there gives nothing away.
const givesAnswerAway = (written: WrittenQuestion) => {
  const question = foldText(written.question);
  const offersAChoice = written.options.filter((option) => named(question, option)).length > 1;
  return !offersAChoice && written.answers.some((answer) => named(question, answer));
};

const repeatsAnOption = (options: ReadonlyArray<string>) =>
  new Set(options.map(foldText)).size !== options.length;

const answerMissingFromOptions = (written: WrittenQuestion) => {
  if (written.options.length === 0) return false;
  const options = new Set(written.options.map(foldText));
  return written.answers.length === 0 || written.answers.some((a) => !options.has(foldText(a)));
};

/**
 * What a reader would find wrong with one question, in words the model can act on. The checks
 * are deliberately cheap and conservative: each names a mistake a model really made, and a
 * correct question never trips them.
 */
export const questionProblems = (written: WrittenQuestion): ReadonlyArray<string> => {
  const problems: Array<string> = [];
  const question = written.question.trim();
  if (!SENTENCE_END.test(question)) problems.push("it is not a finished sentence");
  if (COUNTRY_AS_CAPITAL.some((pattern) => pattern.test(question))) {
    problems.push("it asks which country is a capital; ask for the country whose capital it is");
  }
  if (givesAnswerAway(written)) problems.push("the question contains its own answer");
  if (repeatsAnOption(written.options)) problems.push("two options say the same thing");
  if (answerMissingFromOptions(written)) problems.push("the correct answer is not an option");
  return problems;
};

/** One line per broken question, numbered as the host reads them, for the model to repair. */
export const describeProblems = (
  questions: ReadonlyArray<WrittenQuestion>,
  label: (index: number) => string = (index) => `Question ${index + 1}`,
): ReadonlyArray<string> =>
  questions.flatMap((written, index) => {
    const problems = questionProblems(written);
    if (problems.length === 0) return [];
    return [`${label(index)} ("${written.question.trim()}"): ${problems.join("; ")}.`];
  });
