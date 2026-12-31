import { describe, expect, it } from "vitest";
import { WhoAmI } from "./definition";
import { applyOk, guessing, roleNameFor, roundOver, writing } from "./fixtures.test-support";

describe("Who Am I projections", () => {
  it("hides only the viewer's own unguessed role", () => {
    const state = guessing();
    const view = WhoAmI.projectPlayer(state, "ben");
    const own = view.roles.find((role) => role.createdTo === "ben");
    const others = view.roles.filter((role) => role.createdTo !== "ben");
    expect(own?.name).toBeNull();
    expect(others.every((role) => role.name !== null)).toBe(true);
  });

  it("hides every unguessed role on the shared display", () => {
    const view = WhoAmI.projectDisplay(guessing());
    expect(view.roles.every((role) => role.name === null)).toBe(true);
  });

  it("leaves out a missed guess's words for anyone it would tell a hidden role", () => {
    const state = guessing();
    if (state._tag !== "Guessing") throw new Error("expected Guessing");
    const guesser = state.cards.find((card) => card.position === state.turn)?.holder ?? "";
    const other = state.cards.find((card) => card.holder !== guesser);
    if (other === undefined) throw new Error("expected another card");
    const guess = roleNameFor(other.author);
    const missed = applyOk(state, guesser, { _tag: "Guess", guess });
    const lastGuessOf = (view: ReturnType<typeof WhoAmI.projectDisplay>) =>
      view._tag === "Writing" ? undefined : view.lastGuess;

    expect(lastGuessOf(WhoAmI.projectPlayer(missed, guesser))).toMatchObject({ guess });
    expect(lastGuessOf(WhoAmI.projectPlayer(missed, other.holder))).not.toHaveProperty("guess");
    expect(lastGuessOf(WhoAmI.projectDisplay(missed))).toEqual({
      number: 1,
      playerId: guesser,
      isRight: false,
    });
  });

  it("reveals every role once the round is over", () => {
    const view = WhoAmI.projectDisplay(roundOver());
    expect(view.roles.every((role) => role.name !== null && role.isGuessed)).toBe(true);
  });

  it("flags a written card even while its name is hidden from the holder", () => {
    const start = writing();
    const author = start.cards.find((card) => card.holder === "ben")?.author ?? "";
    const state = applyOk(start, author, { _tag: "WriteRole", name: roleNameFor(author) });
    const view = WhoAmI.projectPlayer(state, "ben");
    if (view._tag !== "Writing") throw new Error("expected the writing phase");
    const own = view.roles.find((role) => role.createdTo === "ben");
    expect(own?.name).toBeNull();
    expect(own?.written).toBe(true);
    expect(view.roles.filter((role) => role.written)).toHaveLength(1);
  });
});
