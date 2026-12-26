import { Arbitrary } from "effect";
import { describe, expect, it } from "vitest";
import { assertProperty, displayWireFor, wireKeys } from "@partyround/game-core/testing";
import { Signal } from "./definition";
import { SignalState } from "./schema/state";
import { applyOk, guessersOf, revealing, roundOver, sending } from "./fixtures.test-support";

const RUNS = 50;
const SECRET_KEYS = ["targetIndex", "candidateIndex", "correct"];

const isSecretPhase = (state: SignalState) =>
  state._tag === "Sending" || state._tag === "Revealing";

type WireGame = { readonly clues?: ReadonlyArray<string> };

const wireGame = (wire: unknown): WireGame => {
  const { view } = wire as { readonly view: { readonly room: { readonly game: WireGame } } };
  return view.room.game;
};

// The grid is public, so an unrevealed clue cannot be told apart by its word; count them instead.
const showsOnlyRevealedClues = (state: SignalState, wire: unknown) =>
  state._tag !== "Revealing" || (wireGame(wire).clues ?? []).length === state.shown;

const leaksNothing = (state: SignalState) => {
  const wire = displayWireFor(Signal, state);
  const keys = wireKeys(wire);
  const noSecretKeys = !isSecretPhase(state) || SECRET_KEYS.every((key) => !keys.includes(key));
  return noSecretKeys && showsOnlyRevealedClues(state, wire);
};

describe("Signal on a display", () => {
  it("never sends the target, a lock's choice or an unrevealed clue, in any state", async () => {
    await assertProperty(Arbitrary.schema(SignalState), leaksNothing, { runs: RUNS });
  });

  it("shows who locked and when, but not what", () => {
    const state = revealing();
    const [guesser = ""] = guessersOf(state);
    const locked = applyOk(state, guesser, { _tag: "Lock", candidateIndex: 2 });
    const keys = wireKeys(displayWireFor(Signal, locked));
    expect(keys).toContain("afterClue");
    expect(keys).not.toContain("candidateIndex");
    expect(keys).not.toContain("targetIndex");
  });

  it("keeps the target off the screen while the Sender chooses clues", () => {
    expect(wireKeys(displayWireFor(Signal, sending()))).not.toContain("targetIndex");
  });

  it("reveals the target and every lock once the round is over", () => {
    const keys = wireKeys(displayWireFor(Signal, roundOver()));
    expect(keys).toContain("targetIndex");
    expect(keys).toContain("correct");
  });
});
