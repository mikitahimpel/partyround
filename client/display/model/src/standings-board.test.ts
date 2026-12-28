import { describe, expect, it } from "@effect/vitest";
import { demoSeats, Standee, Standings } from "@partyround/game-sdk/screen";
import { boardRows } from "./board.ts";
import { standingsBoard } from "./standings-board.ts";
import { playerColor, seatColor } from "./theme/colors.ts";

const player = (playerId: string, points: number | null) => ({
  standee: Standee.Player({ playerId }),
  points,
  mark: "none" as const,
});

describe("standings board", () => {
  it("ranks scores by points, then by name", () => {
    const standings = Standings.Scores({
      entries: [player("p-dev", 0), player("p-ben", 20), player("p-ana", 20)],
    });
    const rows = boardRows(standingsBoard(standings, demoSeats));
    expect(rows.map((row) => [row.name, row.points])).toEqual([
      ["Ana", 20],
      ["Ben", 20],
      ["Dev", 0],
    ]);
  });

  it("gives a player their seat's colour and a team its position's", () => {
    const standings = Standings.Scores({
      entries: [
        player("p-chloe", 5),
        { standee: Standee.Team({ teamId: "t", name: "Blue", tone: 1 }), points: 4, mark: "none" },
      ],
    });
    const [chloe, blue] = boardRows(standingsBoard(standings, demoSeats));
    expect(chloe?.color).toBe(playerColor(demoSeats, "p-chloe"));
    expect(blue).toMatchObject({ id: "t", name: "Blue", color: seatColor(1) });
  });

  it("keeps progress in the game's order", () => {
    const standings = Standings.Progress({
      entries: [player("p-emi", null), player("p-ana", null)],
    });
    const board = standingsBoard(standings, demoSeats);
    expect(board._tag).toBe("Progress");
    expect(boardRows(board).map((row) => row.name)).toEqual(["Emi", "Ana"]);
  });
});
