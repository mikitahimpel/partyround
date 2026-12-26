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
