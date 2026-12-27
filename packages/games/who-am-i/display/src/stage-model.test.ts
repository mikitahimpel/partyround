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
});
