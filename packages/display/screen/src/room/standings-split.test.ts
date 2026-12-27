import { describe, expect, it } from "@effect/vitest";
import { rankedRows } from "@partyround/display-model";

import { splitStandings } from "./standings-split.ts";

const row = (name: string, points: number) => ({
  id: name,
  name,
  color: "#000000",
  points,
  mark: "none" as const,
});

describe("splitStandings", () => {
  it("puts everyone tied first on the winners' side", () => {
    const ranked = rankedRows([row("Ana", 20), row("Chloé", 20), row("Emi", 14), row("Ben", 9)]);
    const split = splitStandings(ranked);
    expect(split.winners.map((entry) => entry.name)).toEqual(["Ana", "Chloé"]);
    expect(split.others.map((entry) => [entry.name, entry.rank])).toEqual([
      ["Emi", 3],
      ["Ben", 4],
    ]);
  });
});
