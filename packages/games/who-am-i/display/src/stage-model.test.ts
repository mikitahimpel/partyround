import { describe, expect, it } from "@effect/vitest";
import { demoSeats } from "@partyround/display-model";

import { whoAmIDemo } from "./demo.ts";
import { whoAmIEyebrow, writerTokens, writtenLabel } from "./stage-model.ts";

const [writing, , firstTurn, laterTurn, over] = whoAmIDemo.map((beat) => beat(0));

describe("who am i stage model", () => {
  it("lights the tokens of players whose role is written", () => {
    const tokens = writerTokens(writing!, demoSeats);
    expect(tokens.filter((token) => token.lit)).toHaveLength(2);
    expect(writtenLabel(tokens)).toBe("2 of 5 written");
  });

  it("labels each moment for the header", () => {
    expect(whoAmIEyebrow(writing!)).toBe("Round 1 · writing");
    expect(whoAmIEyebrow(firstTurn!)).toBe("Round 1 · 0 of 5 guessed");
    expect(whoAmIEyebrow(laterTurn!)).toBe("Round 1 · 2 of 5 guessed");
    expect(whoAmIEyebrow(over!)).toBe("Round 1 · revealed");
  });

  it("shows a portrait only with a name the TV may see", () => {
    const portraits = (view: typeof writing) =>
      view!.roles.map((role) => ("image" in role ? role.image !== undefined : false));
    expect(portraits(firstTurn)).toEqual([false, false, false, false, false]);
    expect(portraits(laterTurn)).toEqual([true, true, false, false, false]);
    expect(portraits(over)).toEqual([true, true, true, false, false]);
    for (const role of laterTurn!.roles) {
      if ("image" in role) expect(role.name).not.toBeNull();
    }
  });
});
