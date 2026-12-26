import { describe, expect, it } from "@effect/vitest";

import { Board, boardRows, scoreBoard, type BoardRow } from "./board.ts";

const row = (name: string, points: number | null): BoardRow => ({
  id: name,
  name,
  color: "#000000",
  points,
  mark: "none",
});

describe("board", () => {
  it("ranks by points, then by name", () => {
    const board = scoreBoard([row("Ben", 2), row("Ana", 5), row("Abe", 2)]);
    expect(boardRows(board).map((entry) => entry.name)).toEqual(["Ana", "Abe", "Ben"]);
  });

  it("has no rows when empty", () => {
    expect(boardRows(Board.Empty())).toEqual([]);
  });
});
