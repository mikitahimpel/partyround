import type { PackQuestion } from "@partyround/game-quiz";
import type { Pack } from "@partyround/protocol-library";

const BUILT_IN = "built-in";

/**
 * The packs a host can play right away, in the order a host looks for them: their own first, as
 * the Library lists them, then the built-in ones in the host's language, then the rest.
 */
export const readyPacksFor = (
  packs: ReadonlyArray<Pack>,
  language: string,
): ReadonlyArray<Pack> => {
  const own = packs.filter((pack) => pack.source !== BUILT_IN);
  const builtIn = packs.filter((pack) => pack.source === BUILT_IN);
  const inLanguage = builtIn.filter((pack) => pack.language === language);
  const otherLanguages = builtIn.filter((pack) => pack.language !== language);
  return [...own, ...inLanguage, ...otherLanguages];
};

/** The questions a pack shows in its spoiler-free preview; none for a game without questions. */
export const previewQuestionsOf = (pack: Pack): ReadonlyArray<PackQuestion> =>
  "questions" in pack.content ? pack.content.questions : [];
