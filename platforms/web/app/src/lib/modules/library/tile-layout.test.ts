import { describe, expect, test } from "vitest";
import { tileLayout } from "./tile-layout";

const rows = (count: number, columns: number) => {
  const { units, spans } = tileLayout(count, columns);
  const result: Array<number> = [];
  let used = units;
  for (const span of spans) {
    if (used + span > units) {
      result.push(0);
      used = 0;
    }
    result[result.length - 1] += 1;
    used += span;
  }
  return result;
};

describe("tileLayout", () => {
  test("rows that come out even keep one unit a tile", () => {
    expect(tileLayout(6, 3)).toEqual({ units: 3, spans: [1, 1, 1, 1, 1, 1] });
    expect(rows(8, 3)).toEqual([3, 3, 2]);
  });

  test("a lone last tile shares the last two rows instead", () => {
    expect(rows(7, 3)).toEqual([3, 2, 2]);
    expect(rows(4, 3)).toEqual([2, 2]);
    expect(rows(9, 4)).toEqual([4, 3, 2]);
  });

  test("a short list keeps tile-sized tiles", () => {
    expect(tileLayout(1, 3)).toEqual({ units: 3, spans: [1] });
    expect(tileLayout(2, 3)).toEqual({ units: 3, spans: [1, 1] });
  });

  test("two across, the last of an odd count keeps its column", () => {
    expect(tileLayout(7, 2)).toEqual({ units: 2, spans: [1, 1, 1, 1, 1, 1, 1] });
    expect(rows(7, 2)).toEqual([2, 2, 2, 1]);
    expect(tileLayout(3, 2)).toEqual({ units: 2, spans: [1, 1, 1] });
  });
});
