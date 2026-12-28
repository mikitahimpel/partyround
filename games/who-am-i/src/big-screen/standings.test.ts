import { describe, expect, it } from "vitest";
import { demoSeats, type Standings } from "@partyround/game-sdk/screen";
import { whoAmIDemo } from "./demo";
import { whoAmIStandings } from "./standings";

const viewAt = (beat: number) => whoAmIDemo[beat]!(0);

const marksOf = (standings: Standings) =>
  standings._tag === "Empty" ? [] : standings.entries.map((entry) => entry.mark);

describe("who am i standings", () => {
  it("marks who has written while roles are written", () => {
    expect(marksOf(whoAmIStandings(viewAt(0), demoSeats))).toEqual([
      "done",
      "done",
      "none",
      "none",
      "none",
    ]);
  });

  it("marks guessed players and whose turn it is", () => {
    expect(marksOf(whoAmIStandings(viewAt(3), demoSeats))).toEqual([
      "done",
      "done",
      "turn",
      "none",
      "none",
    ]);
  });

  it("never shows a name that was not guessed while guessing", () => {
    const view = viewAt(3);
    const leaked = view.roles.filter((role) => !role.isGuessed && role.name !== null);
    expect(leaked).toEqual([]);
  });
});
