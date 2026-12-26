import { describe, expect, it } from "@effect/vitest";

import { boardRows, scoreBoard, type BoardRow } from "./board.ts";
import { podiumPlaces } from "./podium.ts";

const row = (name: string, points: number | null): BoardRow => ({
  id: name,
  name,
  color: "#000000",
  points,
  mark: "none",
});

const summary = (rows: ReadonlyArray<BoardRow>) =>
  podiumPlaces(boardRows(scoreBoard(rows))).map((place) => ({
    rank: place.rank,
    names: place.standings.map((entry) => entry.name),
  }));

describe("podiumPlaces", () => {
  it("shares a place between players tied on the board, in board order", () => {
    expect(summary([row("Ben", 5), row("Ana", 5), row("Chloé", 2), row("Dev", 1)])).toEqual([
      { rank: 1, names: ["Ana", "Ben"] },
      { rank: 3, names: ["Chloé"] },
    ]);
  });

  it("counts a player without points as zero", () => {
    expect(summary([row("Ana", 1), row("Ben", null), row("Chloé", 0)])).toEqual([
      { rank: 1, names: ["Ana"] },
      { rank: 2, names: ["Ben", "Chloé"] },
    ]);
  });
});
