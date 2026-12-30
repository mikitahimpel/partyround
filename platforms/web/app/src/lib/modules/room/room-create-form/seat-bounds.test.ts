import { MAX_CONTESTANTS, MIN_CONTESTANTS } from "@partyround/game-board";
import { describe, expect, it } from "vitest";
import { clampSeats, playersIn, seatBoundsFor } from "./seat-bounds";

describe("seat bounds", () => {
  it("counts Board's contestants and gives its host a seat on top", () => {
    expect(seatBoundsFor("board")).toEqual({ min: MIN_CONTESTANTS, max: MAX_CONTESTANTS });
    expect(clampSeats("board", 20)).toBe(MAX_CONTESTANTS + 1);
    expect(clampSeats("board", 2)).toBe(MIN_CONTESTANTS + 1);
    expect(playersIn("board", MAX_CONTESTANTS + 1)).toBe(MAX_CONTESTANTS);
  });

  it("keeps the wider range for the other games, where the host plays", () => {
    expect(clampSeats("quiz", 20)).toBe(20);
    expect(clampSeats("who-am-i", 1)).toBe(2);
    expect(playersIn("quiz", 8)).toBe(8);
  });
});
