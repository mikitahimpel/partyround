import { describe, expect, it } from "vitest";
import { clampSeats } from "./seat-bounds";

describe("seat bounds", () => {
  it("keeps a Signal room between 3 and 12 seats", () => {
    expect(clampSeats("signal", 20)).toBe(12);
    expect(clampSeats("signal", 2)).toBe(3);
  });

  it("keeps the wider range for the other games", () => {
    expect(clampSeats("quiz", 20)).toBe(20);
    expect(clampSeats("who-am-i", 1)).toBe(2);
  });
});
