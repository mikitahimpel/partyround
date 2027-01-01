import type { Locale } from "$lib/paraglide/runtime";

/**
 * Themes offered as chips in the room's "New quiz" sheet, one tap from a generated quiz. The
 * server has no endpoint that suggests quiz themes yet, so these are fixed per language.
 */
const TOPICS: Record<Locale, ReadonlyArray<string>> = {
  en: [
    "90s music",
    "Space",
    "Harry Potter",
    "World capitals",
    "Movie quotes",
    "Football",
    "Food around the world",
    "Animals",
  ],
  ru: [
    "Советские мультфильмы",
    "Музыка 2000-х",
    "Гарри Поттер",
    "Новый год в кино",
    "Столицы мира",
    "Футбол",
    "Космос",
    "Кухни мира",
  ],
};

export const quizTopicsFor = (locale: Locale): ReadonlyArray<string> => TOPICS[locale];
