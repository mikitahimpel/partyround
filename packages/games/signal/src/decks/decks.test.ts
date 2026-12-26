import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { Deck } from "../schema/deck";
import { BUILT_IN_DECKS, builtInDeck } from ".";

const decode = Schema.decodeUnknownResult(Deck);

describe("Signal decks", () => {
  for (const [locale, decks] of Object.entries(BUILT_IN_DECKS)) {
    for (const deck of decks) {
      it(`${deck.id} is a valid ${locale} deck`, () => {
        expect(deck.locale).toBe(locale);
        expect(Result.isSuccess(decode(deck))).toBe(true);
      });
    }
  }

  it("uses each deck id once", () => {
    const ids = Object.values(BUILT_IN_DECKS).flatMap((decks) => decks.map((deck) => deck.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("refuses a deck that repeats a word in another case", () => {
    const deck = builtInDeck("en");
    const repeated = { ...deck, clues: [...deck.clues, deck.candidates[0]?.toUpperCase()] };
    expect(Result.isFailure(decode(repeated))).toBe(true);
  });

  it("refuses a deck too small for a round", () => {
    const deck = builtInDeck("en");
    expect(Result.isFailure(decode({ ...deck, candidates: deck.candidates.slice(0, 5) }))).toBe(
      true,
    );
    expect(Result.isFailure(decode({ ...deck, clues: deck.clues.slice(0, 15) }))).toBe(true);
  });

  it("falls back to the locale's first deck for an unknown id", () => {
    expect(builtInDeck("ru", "missing").id).toBe("ru-home");
    expect(builtInDeck("en", "en-city").id).toBe("en-city");
  });
});
