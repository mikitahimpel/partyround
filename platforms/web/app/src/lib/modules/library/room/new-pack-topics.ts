import type { Locale } from "$lib/paraglide/runtime";

type GeneratedGame = "board" | "who-am-i";

/**
 * Themes offered as chips in the room's "New board" and "New roles" sheets. The server has no
 * endpoint that suggests themes yet, so these are fixed per game and language.
 */
const TOPICS: Record<GeneratedGame, Record<Locale, ReadonlyArray<string>>> = {
  board: {
    en: [
      "Movies of the 90s",
      "Space",
      "World food",
      "Sports legends",
      "Music charts",
      "Inventions",
    ],
    ru: ["Кино 90-х", "Космос", "Кухни мира", "Легенды спорта", "Хиты 2000-х", "Изобретения"],
  },
  "who-am-i": {
    en: [
      "Movie heroes",
      "Famous scientists",
      "Cartoon characters",
      "Animals",
      "Pop stars",
      "Office life",
    ],
    ru: [
      "Герои кино",
      "Великие учёные",
      "Мультгерои",
      "Животные",
      "Звёзды эстрады",
      "Офисная жизнь",
    ],
  },
};

export const packTopicsFor = (game: GeneratedGame, locale: Locale): ReadonlyArray<string> =>
  TOPICS[game][locale];
