import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { Signal } from "../definition";
import { builtInDeck } from "../decks";
import { Deck, DeckInput } from "../schema/deck";
import type { SignalState } from "../schema/state";
import { revealing, roundOver, sending } from "../fixtures.test-support";

const imageIdFor = (index: number) =>
  `0b5d6c1e-1d2a-4c3b-8f4e-${index.toString(16).padStart(12, "0")}`;

type WithTable = Extract<SignalState, { readonly table: unknown }>;

// Every candidate of the deck gets a picture, so whichever word is the target has one.
const withPictures = <S extends WithTable>(state: S): S => {
  const pictures = state.table.deck.candidates.map((word, index) => ({
    word,
    image: { imageId: imageIdFor(index), alt: word },
  }));
  return { ...state, table: { ...state.table, deck: { ...state.table.deck, pictures } } };
};

const accepts = (schema: Schema.Codec<unknown, unknown>, input: unknown) =>
  Result.isSuccess(Schema.decodeUnknownResult(schema)(input));

describe("Signal deck pictures", () => {
  const deck = builtInDeck("en");
  const [first = "", second = ""] = deck.candidates;

  it("accepts pictures for candidate words only, one per word", () => {
    const picture = (word: string) => ({ word, image: { imageId: imageIdFor(1) } });
    expect(accepts(Deck, { ...deck, pictures: [picture(first), picture(second)] })).toBe(true);
    expect(accepts(Deck, { ...deck, pictures: [picture(deck.clues[0] ?? "")] })).toBe(false);
    expect(accepts(Deck, { ...deck, pictures: [picture(first), picture(first)] })).toBe(false);
  });

  it("takes a picture to draw only from an author", () => {
    const drawn = { ...deck, pictures: [{ word: first, image: { generate: "A " + first } }] };
    expect(accepts(Deck, drawn)).toBe(false);
    expect(accepts(DeckInput, drawn)).toBe(true);
  });
});

describe("Signal pictures on screens", () => {
  it("shows no picture while the target is secret", () => {
    for (const state of [withPictures(sending()), withPictures(revealing())]) {
      const views = [Signal.projectDisplay(state), Signal.projectPlayer(state, "ben")];
      for (const view of views) expect(JSON.stringify(view)).not.toContain("0b5d6c1e");
    }
  });

  it("shows the target's picture at the reveal, and only that one", () => {
    const state = withPictures(roundOver());
    const view = Signal.projectDisplay(state);
    if (view._tag !== "RoundOver") throw new Error("expected RoundOver");
    const target = state.round.candidates[state.round.targetIndex];
    expect(view.targetImage?.alt).toBe(target);
    expect(JSON.stringify(view).match(/0b5d6c1e/g)).toHaveLength(1);
  });

  it("reveals without a picture when the deck has none", () => {
    const view = Signal.projectDisplay(roundOver());
    expect("targetImage" in view).toBe(false);
  });
});
