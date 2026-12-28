import { describe, expect, it } from "@effect/vitest";

import { boardRows, scoreBoard, type BoardRow } from "./board.ts";
import { podiumPlaces, rankedRows, winnerDetail, winnerHeadline } from "./podium.ts";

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

const ranked = (rows: ReadonlyArray<BoardRow>) => rankedRows(rows);

describe("final standings", () => {
  it("uses competition ranking", () => {
    const rows = ranked([row("Ana", 20), row("Chloé", 20), row("Emi", 14), row("Ben", 9)]);
    expect(rows.map((entry) => entry.rank)).toEqual([1, 1, 3, 4]);
  });

  it("names everyone tied for first in the headline", () => {
    const pair = ranked([row("Ana", 20), row("Chloé", 20), row("Ben", 2)]);
    const trio = ranked([row("Ana", 3), row("Ben", 3), row("Chloé", 3)]);
    const solo = ranked([row("Ana", 3), row("Ben", 1)]);
    expect(winnerHeadline(pair, "en")).toBe("Ana & Chloé win");
    expect(winnerHeadline(trio, "en")).toBe("Ana, Ben & Chloé win");
    expect(winnerHeadline(solo, "en")).toBe("Ana wins");
    expect(winnerHeadline(pair, "ru")).toBe("Ana и Chloé побеждают");
    expect(winnerHeadline(solo, "ru")).toBe("Ana побеждает");
  });

  it("says what the winners scored", () => {
    const tied = ranked([row("Ana", 20), row("Chloé", 20)]);
    const one = ranked([row("Ana", 1), row("Ben", 0)]);
    expect(winnerDetail(tied, "en")).toBe("Tied at 20 points");
    expect(winnerDetail(one, "en")).toBe("With 1 point");
    expect(winnerDetail(tied, "ru")).toBe("Поровну: 20 очков");
    expect(winnerDetail(ranked([row("Ana", 3)]), "ru")).toBe("Набрано 3 очка");
  });
});
