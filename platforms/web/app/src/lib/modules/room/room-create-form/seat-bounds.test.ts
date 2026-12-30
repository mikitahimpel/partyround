import { describe, expect, it } from "vitest";
import { clampSeats } from "./seat-bounds";

describe("seat bounds", () => {
  it("keeps a Board room between 3 and 9 seats", () => {
    expect(clampSeats("board", 20)).toBe(9);
    expect(clampSeats("board", 2)).toBe(3);
  });

  it("keeps the wider range for the other games", () => {
    expect(clampSeats("quiz", 20)).toBe(20);
    expect(clampSeats("who-am-i", 1)).toBe(2);
  });
});
