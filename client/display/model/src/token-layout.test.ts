import { describe, expect, it } from "@effect/vitest";

import { tokenWidthFor } from "./token-layout.ts";

describe("tokenWidthFor", () => {
  it("keeps a few tokens at their full size", () => {
    expect(tokenWidthFor(3, 1400)).toBe(230);
  });

  it("shares the row between many tokens, never below a readable size", () => {
    expect(tokenWidthFor(8, 1400)).toBe(165);
    expect(tokenWidthFor(12, 1400)).toBe(150);
  });
});
