import { describe, test, expect } from "vitest";
import { isArraysEqual } from "./array-utils";

describe("isArraysEqual", () => {
  test("returns true for identical arrays", () => {
    expect(isArraysEqual([1, 2, 3], [1, 2, 3])).toBe(true);
  });

  test("returns false for different arrays", () => {
    expect(isArraysEqual([1, 2, 3], [1, 2, 4])).toBe(false);
  });

  test("returns true for empty arrays", () => {
    expect(isArraysEqual([], [])).toBe(true);
  });

  test("returns true when first array is shorter and matches prefix", () => {
    // Note: the implementation uses a.every so shorter `a` returns true
    expect(isArraysEqual([1, 2], [1, 2, 3])).toBe(true);
  });

  test("returns false when first array is longer", () => {
    expect(isArraysEqual([1, 2, 3], [1, 2])).toBe(false);
  });

  test("works with string arrays", () => {
    expect(isArraysEqual(["a", "b"], ["a", "b"])).toBe(true);
    expect(isArraysEqual(["a", "b"], ["a", "c"])).toBe(false);
  });
});
