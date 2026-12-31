import { describe, expect, test } from "vitest";
import { gridColumns } from "./grid-columns";

describe("gridColumns", () => {
  test("splits evenly when a divisor fits", () => {
    expect(gridColumns(6, 5)).toBe(3);
    expect(gridColumns(4, 5)).toBe(4);
    expect(gridColumns(8, 5)).toBe(4);
    expect(gridColumns(10, 5)).toBe(5);
  });

  test("fills the last row as far as it can when nothing divides", () => {
    expect(gridColumns(7, 5)).toBe(4);
    expect(gridColumns(5, 4)).toBe(3);
    expect(gridColumns(5, 5)).toBe(5);
  });

  test("never takes more columns than tiles or than fit", () => {
    expect(gridColumns(3, 5)).toBe(3);
    expect(gridColumns(6, 2)).toBe(2);
    expect(gridColumns(1, 5)).toBe(1);
    expect(gridColumns(5, 1)).toBe(1);
  });
});
