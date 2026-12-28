import type { Deck, DeckLocale } from "../schema/deck";
import { EN_DECKS } from "./en";
import { RU_DECKS } from "./ru";

type DeckShelf = readonly [Deck, ...ReadonlyArray<Deck>];

export const BUILT_IN_DECKS: Readonly<Record<DeckLocale, DeckShelf>> = {
  en: EN_DECKS,
  ru: RU_DECKS,
};

export const builtInDeck = (locale: DeckLocale, deckId?: string): Deck => {
  const shelf = BUILT_IN_DECKS[locale];
  return shelf.find((deck) => deck.id === deckId) ?? shelf[0];
};
