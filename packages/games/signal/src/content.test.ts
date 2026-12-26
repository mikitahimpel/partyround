import { Arbitrary, Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { assertProperty, configuresCleanly } from "@partyround/game-core/testing";
import { SignalContent, SignalPackContent } from "./content";
import { builtInDeck } from "./decks";
import { Signal } from "./definition";
import { context } from "./fixtures.test-support";
import { DeckWord } from "./schema/deck";

const decode = Schema.decodeUnknownResult(SignalPackContent);

const issueOf = (input: unknown) => {
  const result = decode(input);
  return Result.isFailure(result) ? result.failure.message : "accepted";
};

const deck = builtInDeck("en");
const choosing = () => Signal.initial({}, context());

describe("SignalPackContent", () => {
  it("accepts a built-in deck", () => {
    expect(issueOf({ deck })).toBe("accepted");
  });

  it("refuses a deck with too few candidates or clues", () => {
    expect(issueOf({ deck: { ...deck, candidates: deck.candidates.slice(0, 5) } })).toContain(
      "candidates",
    );
    expect(issueOf({ deck: { ...deck, clues: deck.clues.slice(0, 15) } })).toContain("clues");
  });

  it("refuses a word used twice", () => {
    const repeated = { ...deck, clues: [...deck.clues, deck.candidates[0]!.toUpperCase()] };
    expect(issueOf({ deck: repeated })).toContain("distinct");
  });

  it("sets the cycles a game night asks for", () => {
    const pack = Schema.decodeUnknownSync(SignalPackContent)({ deck });
    expect(SignalContent.toConfigure(pack, { cycles: 2 }).map((action) => action._tag)).toEqual([
      "PickDeck",
      "SetCycles",
    ]);
  });
});

const words = (minLength: number, maxLength: number) =>
  Arbitrary.array(Arbitrary.schema(DeckWord), { minLength, maxLength });

describe("Signal packs", () => {
  it("load into a choosing game whatever the pack holds", async () => {
    const packs = Arbitrary.all({ candidates: words(6, 30), clues: words(16, 40) }).pipe(
      Arbitrary.map((lists) => decode({ deck: { ...deck, ...lists } })),
      Arbitrary.filter(Result.isSuccess),
      Arbitrary.map((result) => result.success),
    );
    const loads = configuresCleanly({
      content: SignalContent,
      definition: Signal,
      initial: choosing(),
      context: context(),
      settings: { cycles: 3 },
    });
    await assertProperty(packs, loads, { runs: 30 });
  });
});
