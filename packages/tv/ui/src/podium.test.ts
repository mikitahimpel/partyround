import { describe, expect, it } from "@effect/vitest";

import { boardRows, scoreBoard, type BoardRow } from "./board.ts";
import { podiumPlaces } from "./podium.ts";

const row = (name: string, points: number): BoardRow => ({
  id: name,
  name,
  color: "#000000",
  points,
  mark: "none",
});

const summary = (rows: ReadonlyArray<BoardRow>) =>
  podiumPlaces(boardRows(scoreBoard(rows))).map((place) => ({
    rank: place.rank,
    names: place.rows.map((entry) => entry.name),
  }));

describe("podiumPlaces", () => {
  it("gives each player a place when nobody ties", () => {
    expect(summary([row("Ana", 3), row("Ben", 2), row("Chloé", 1), row("Dev", 0)])).toEqual([
      { rank: 1, names: ["Ana"] },
      { rank: 2, names: ["Ben"] },
      { rank: 3, names: ["Chloé"] },
    ]);
  });

  it("shares a place between tied players and skips the ranks they fill", () => {
    expect(summary([row("Ana", 5), row("Ben", 5), row("Chloé", 2), row("Dev", 1)])).toEqual([
      { rank: 1, names: ["Ana", "Ben"] },
      { rank: 3, names: ["Chloé"] },
    ]);
  });

  it("puts everyone on one step when all are tied", () => {
    expect(summary([row("Ana", 0), row("Ben", 0), row("Chloé", 0), row("Dev", 0)])).toEqual([
      { rank: 1, names: ["Ana", "Ben", "Chloé", "Dev"] },
    ]);
  });
});
