import type { DeckLocale, DeckSummary } from "@partyround/game-signal";
import * as m from "$lib/paraglide/messages";

// Built-in decks carry titles in their own language; the screens name them in the reader's.
const BUILT_IN_TITLES: Readonly<Record<string, () => string>> = {
  "en-home": m.game_signal_deck_home,
  "ru-home": m.game_signal_deck_home,
  "en-nature": m.game_signal_deck_nature,
  "ru-nature": m.game_signal_deck_nature,
  "en-city": m.game_signal_deck_city,
  "ru-city": m.game_signal_deck_city,
};

const LOCALE_NAMES: Readonly<Record<DeckLocale, () => string>> = {
  en: m.game_signal_deck_language_en,
  ru: m.game_signal_deck_language_ru,
};

export const deckTitle = (deck: DeckSummary) => BUILT_IN_TITLES[deck.id]?.() ?? deck.title;

export const deckLanguage = (locale: DeckLocale) => LOCALE_NAMES[locale]();
