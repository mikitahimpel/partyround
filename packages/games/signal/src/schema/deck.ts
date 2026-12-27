import { Schema } from "effect";
import { ImageInput, ImageRef } from "@partyround/game-core";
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

type DeckWords = {
  readonly candidates: ReadonlyArray<string>;
  readonly pictures?: ReadonlyArray<{ readonly word: string }> | undefined;
};

const picturedCandidates = (deck: DeckWords) => {
  const candidates = new Set(deck.candidates.map(foldWord));
  const pictured = (deck.pictures ?? []).map((picture) => foldWord(picture.word));
  return (
    pictured.every((word) => candidates.has(word)) && new Set(pictured).size === pictured.length
  );
};

// Stored decks hold `ImageRef`s; authored ones may still ask for a `{ generate }` picture.
const makeDeck = <Picture extends Schema.Codec<{ readonly word: string }, unknown>>(
  picture: Picture,
) =>
  Schema.Struct({
    id: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(DECK_ID_MAX_LENGTH)),
    title: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(DECK_TITLE_MAX_LENGTH)),
    locale: DeckLocale,
    candidates: Schema.Array(DeckWord).check(
      Schema.isBetweenLength(CANDIDATES_PER_ROUND, MAX_CANDIDATES_PER_DECK),
    ),
    clues: Schema.Array(DeckWord).check(Schema.isBetweenLength(GRID_SIZE, MAX_CLUES_PER_DECK)),
    // Optional pictures for candidate words, shown on the TV when the round reveals the word.
    pictures: Schema.optional(
      Schema.Array(picture).check(Schema.isMaxLength(MAX_CANDIDATES_PER_DECK)),
    ),
  }).check(
    Schema.makeFilter(hasDistinctWords, {
      message: "Every word in a deck must be distinct, ignoring case",
    }),
    Schema.makeFilter(picturedCandidates, {
      message: "Each picture names a different candidate word of the deck",
    }),
  );

export const Deck = makeDeck(Schema.Struct({ word: DeckWord, image: ImageRef }));
export const DeckInput = makeDeck(Schema.Struct({ word: DeckWord, image: ImageInput }));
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

/** The picture for a candidate word, if the deck has one. */
export const pictureFor = (deck: Deck, word: string): ImageRef | undefined =>
  deck.pictures?.find((picture) => foldWord(picture.word) === foldWord(word))?.image;
