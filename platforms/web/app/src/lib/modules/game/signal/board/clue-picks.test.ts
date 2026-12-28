import { describe, expect, it } from "vitest";
import { fullPicks, pickOrder, togglePick } from "./clue-picks";

describe("clue picks", () => {
  it("adds picks in order and removes a pick on a second tap", () => {
    const picked = [4, 9, 1].reduce(togglePick, []);
    expect(picked).toEqual([4, 9, 1]);
    expect(togglePick(picked, 9)).toEqual([4, 1]);
  });

  it("ignores a fourth pick", () => {
    expect(togglePick([1, 2, 3], 7)).toEqual([1, 2, 3]);
  });

  it("is complete only with three picks", () => {
    expect(fullPicks([1, 2])).toBeNull();
    expect(fullPicks([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("numbers each pick by its position", () => {
    expect(pickOrder([5, 2], 2)).toBe(2);
    expect(pickOrder([5, 2], 8)).toBeNull();
  });
});
