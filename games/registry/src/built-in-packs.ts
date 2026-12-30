import { BUILT_IN_SETS } from "@partyround/game-board";
import { QUIZ_BUILT_IN_PACKS } from "@partyround/game-quiz";
import type { PackBody } from "./content";

const BUILT_IN_PREFIX = "built-in-";

/** A pack a game ships with: every account can play it, and nobody can change it. */
export type BuiltInPack = PackBody & {
  readonly id: string;
  readonly title: string;
  readonly language: "en" | "ru";
};

const boardPacks = Object.values(BUILT_IN_SETS).flatMap((shelf) =>
  shelf.map((set): BuiltInPack => ({
    id: `${BUILT_IN_PREFIX}board-${set.id}`,
    gameId: "board",
    title: set.title,
    language: set.locale,
    content: { set },
  })),
);

const quizPacks = QUIZ_BUILT_IN_PACKS.map((pack): BuiltInPack => ({
  id: `${BUILT_IN_PREFIX}quiz-${pack.locale}`,
  gameId: "quiz",
  title: pack.title,
  language: pack.locale,
  content: pack.content,
}));

export const builtInPacks: ReadonlyArray<BuiltInPack> = [...boardPacks, ...quizPacks];

export const isBuiltInPackId = (id: string) => id.startsWith(BUILT_IN_PREFIX);

export const builtInPack = (id: string) => builtInPacks.find((pack) => pack.id === id);
