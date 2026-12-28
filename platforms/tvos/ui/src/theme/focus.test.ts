import { describe, expect, it } from "@effect/vitest";

import { reanimatedSpring } from "./focus.ts";

describe("tv springs", () => {
  it("maps token springs to Reanimated's duration and damping ratio", () => {
    expect(reanimatedSpring({ damping: 0.8, response: 0.4 })).toEqual({
      dampingRatio: 0.8,
      duration: 400,
    });
  });
});
