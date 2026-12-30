import type { QuizPackContent } from "../content";
import { EN_PACK } from "./en";
import { RU_PACK } from "./ru";

/** A pack the game ships with, in one language. */
export interface QuizBuiltInPack {
  readonly locale: "en" | "ru";
  readonly title: string;
  readonly content: QuizPackContent;
}

export const QUIZ_BUILT_IN_PACKS: ReadonlyArray<QuizBuiltInPack> = [
  { locale: "en", title: "Warm-up quiz", content: EN_PACK },
  { locale: "ru", title: "Разминка", content: RU_PACK },
];
