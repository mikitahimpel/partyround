// A typed answer "The Beatles" matches "beatles": a leading article carries no meaning.
const LEADING_ARTICLE = /^(the|a|an) /;

/** Case, «ё», punctuation, quotes and spacing folded, and a leading English article dropped. */
export const normalizeAnswer = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(LEADING_ARTICLE, "");

/** Whether a typed response is the answer or one of its accepted spellings. */
export const matchesAnswer = (
  response: string,
  answer: string,
  aliases: ReadonlyArray<string> = [],
): boolean => {
  const given = normalizeAnswer(response);
  if (given === "") return false;
  return [answer, ...aliases].some((accepted) => normalizeAnswer(accepted) === given);
};
