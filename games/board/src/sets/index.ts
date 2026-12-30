import type { QuestionSet, SetLocale } from "../schema/question-set";
import { EN_SETS } from "./en";
import { RU_SETS } from "./ru";

type SetShelf = readonly [QuestionSet, ...ReadonlyArray<QuestionSet>];

export const BUILT_IN_SETS: Readonly<Record<SetLocale, SetShelf>> = { en: EN_SETS, ru: RU_SETS };

export const builtInSet = (locale: SetLocale, setId?: string): QuestionSet => {
  const shelf = BUILT_IN_SETS[locale];
  return shelf.find((set) => set.id === setId) ?? shelf[0];
};
