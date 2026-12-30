import type { BoardSize } from "@partyround/game-board";
import type { Locale } from "@partyround/protocol-http";
import type { GameModeId } from "@partyround/schema";
import * as m from "$lib/paraglide/messages";

// Each game names its items in its content summary; these are the units the games use today.
const SIZE_LABELS: Record<string, (inputs: { count: number }) => string> = {
  questions: m.pack_size_questions,
  roles: m.pack_size_roles,
};

// The unit each game's content summary uses, for a size known before the pack exists.
const GAME_UNITS = {
  quiz: "questions",
  "who-am-i": "roles",
  board: "questions",
} as const satisfies Record<GameModeId, string>;

const LANGUAGE_NAMES = {
  en: m.pack_language_en,
  ru: m.pack_language_ru,
} as const satisfies Record<Locale, () => string>;

/** "12 questions", with the plural the locale needs; an unknown unit reads as the game wrote it. */
export const packSizeLabel = (count: number, unit: string): string =>
  SIZE_LABELS[unit]?.({ count }) ?? m.library_item_count({ count, unit });

/** "12 questions" for a quiz, "12 roles" for Who Am I: a size the game's items are named in. */
export const gameSizeLabel = (gameId: GameModeId, count: number): string =>
  packSizeLabel(count, GAME_UNITS[gameId]);

/** A pack's language, named in the language of the page: "Russian", "Английский". */
export const packLanguageLabel = (language: Locale): string => LANGUAGE_NAMES[language]();

/** A board's shape: "3 themes × 3 questions · 1 round · no final", in the page's language. */
export const boardSizeLabel = (size: BoardSize): string => {
  const grid = `${m.board_size_themes({ count: size.themes })} × ${m.pack_size_questions({
    count: size.questions,
  })}`;
  const final = size.final ? m.board_size_with_final() : m.board_size_no_final();
  return [grid, m.board_size_rounds({ count: size.rounds }), final].join(" · ");
};
