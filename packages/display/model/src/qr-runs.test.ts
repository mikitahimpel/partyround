import { describe, expect, it } from "@effect/vitest";

import { qrRuns } from "./qr-runs.ts";

describe("qrRuns", () => {
  it("merges neighbouring dark modules of a row into one run", () => {
    const matrix = [
      [true, true, false, true],
      [false, false, false, false],
      [false, true, true, true],
    ];
    expect(qrRuns(matrix)).toEqual([
      { row: 0, start: 0, length: 2 },
      { row: 0, start: 3, length: 1 },
      { row: 2, start: 1, length: 3 },
    ]);
  });
});
