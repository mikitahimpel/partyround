import { describe, expect, it } from "@effect/vitest";
import { boardRows } from "@partyround/tv-ui/model";
import { demoSeats } from "@partyround/tv-ui/demo";

import { quizBoard } from "./board.ts";
import { quizDemo } from "./demo.ts";

const viewAt = (beat: number) => quizDemo[beat]!(0);

describe("quiz board", () => {
  it("ticks the players who answered the open question", () => {
    const rows = boardRows(quizBoard(viewAt(2), demoSeats));
    expect(rows.filter((row) => row.mark === "done")).toHaveLength(4);
  });

  it("ranks players by points once the round is over", () => {
    const rows = boardRows(quizBoard(viewAt(4), demoSeats));
    expect(rows.map((row) => row.points)).toEqual([20, 20, 20, 0, 0]);
  });

  it("ranks teams as teams", () => {
    const teams = [
      { id: "t-red", name: "Red", playerIds: ["p-ana", "p-ben"] },
      { id: "t-blue", name: "Blue", playerIds: ["p-chloe"] },
    ];
    const over = viewAt(4);
    const view = over._tag === "RoundOver" ? { ...over, teams } : over;
    const rows = boardRows(quizBoard(view, demoSeats));
    expect(rows.map((row) => [row.name, row.points])).toEqual([
      ["Blue", 20],
      ["Red", 20],
    ]);
  });
});
