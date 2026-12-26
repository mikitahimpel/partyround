import { describe, expect, it } from "vitest";
import { WhoAmI } from "./definition";
import { guessing, roundOver } from "./fixtures.test-support";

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
});
