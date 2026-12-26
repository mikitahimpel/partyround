import { Schema } from "effect";
import { CANDIDATES_PER_ROUND, GRID_SIZE } from "../rules";

const WORD_MAX_LENGTH = 24;
const DECK_ID_MAX_LENGTH = 64;
const DECK_TITLE_MAX_LENGTH = 60;
const MAX_CANDIDATES_PER_DECK = 80;
const MAX_CLUES_PER_DECK = 160;

export const DeckLocale = Schema.Literals(["en", "ru"]);
export type DeckLocale = typeof DeckLocale.Type;

export const DeckWord = Schema.Trim.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(WORD_MAX_LENGTH),
);

const foldWord = (word: string) => word.trim().toLocaleLowerCase();

const hasDistinctWords = (deck: {
  readonly candidates: ReadonlyArray<string>;
  readonly clues: ReadonlyArray<string>;
}) => {
  const words = [...deck.candidates, ...deck.clues].map(foldWord);
  return new Set(words).size === words.length;
};

export const Deck = Schema.Struct({
  id: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(DECK_ID_MAX_LENGTH)),
  title: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(DECK_TITLE_MAX_LENGTH)),
  locale: DeckLocale,
  candidates: Schema.Array(DeckWord).check(
    Schema.isBetweenLength(CANDIDATES_PER_ROUND, MAX_CANDIDATES_PER_DECK),
  ),
  clues: Schema.Array(DeckWord).check(Schema.isBetweenLength(GRID_SIZE, MAX_CLUES_PER_DECK)),
}).check(
  Schema.makeFilter(hasDistinctWords, {
    message: "Every word in a deck must be distinct, ignoring case",
  }),
);
export type Deck = typeof Deck.Type;

export const DeckSummary = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  locale: DeckLocale,
});
export type DeckSummary = typeof DeckSummary.Type;

export const summarizeDeck = (deck: Deck): DeckSummary => ({
  id: deck.id,
  title: deck.title,
  locale: deck.locale,
});
