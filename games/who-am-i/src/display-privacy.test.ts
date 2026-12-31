import { Arbitrary } from "effect";
import { describe, it } from "vitest";
import {
  assertProperty,
  displayWireFor,
  wireKeys,
  wireStrings,
} from "@partyround/game-sdk/testing";
import { WhoAmI } from "./definition";
import { WhoAmIState } from "./schema";
import { guessing } from "./fixtures.test-support";

const STATE_KEYS = ["cards", "secret"];

// Player ids are public: an author, a holder, the player who made the last guess.
const publicStrings = (state: WhoAmIState) => {
  const lastGuesser =
    state._tag === "Writing" || state.lastGuess === undefined ? [] : [state.lastGuess.playerId];
  return new Set([
    ...lastGuesser,
    ...state.cards.flatMap((card) => {
      const guessed = card.secret._tag === "Guessed" ? [card.secret.name] : [];
      return [card.author, card.holder, ...guessed];
    }),
  ]);
};

// Names no viewer may see yet; a name that is also public for another reason cannot be told apart.
const secretNames = (state: WhoAmIState) => {
  if (state._tag === "RoundOver") return [];
  const visible = publicStrings(state);
  return state.cards.flatMap((card) =>
    card.secret._tag === "Written" && !visible.has(card.secret.name) ? [card.secret.name] : [],
  );
};

const leaksNothing = (state: WhoAmIState) => {
  const wire = displayWireFor(WhoAmI, state);
  const strings = new Set(wireStrings(wire));
  const keys = wireKeys(wire);
  const noStateKeys = STATE_KEYS.every((key) => !keys.includes(key));
  return noStateKeys && secretNames(state).every((name) => !strings.has(name));
};

describe("Who Am I on a display", () => {
  it("never sends an unguessed role name, in any state", async () => {
    await assertProperty(Arbitrary.schema(WhoAmIState), leaksNothing);
  });

  it("sends no written name while players are guessing", () => {
    const state = guessing();
    const strings = wireStrings(displayWireFor(WhoAmI, state));
    const written = state.cards.map((card) =>
      card.secret._tag === "Blank" ? "" : card.secret.name,
    );
    if (written.some((name) => strings.includes(name))) throw new Error("a role name leaked");
  });
});
