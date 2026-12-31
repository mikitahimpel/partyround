import { describe, expect, it } from "@effect/vitest";

import { demoStillAt } from "./demo-display.ts";
import { demoScript } from "./demo-script.ts";

const AT = 1_000_000;

describe("demoStillAt", () => {
  it("builds the beat as it looks at the given time", () => {
    const countdown = demoScript.findIndex((beat) => {
      const screen = beat.show(AT);
      return screen._tag === "InRoom" && screen.stage._tag === "Starting";
    });
    const still = demoStillAt(countdown, AT);
    const startsAt =
      still._tag === "InRoom" && still.stage._tag === "Starting" && still.stage.startsAt;
    expect(startsAt).toBeGreaterThan(AT);
  });

  it("wraps past the end of the script, the way the loop does", () => {
    expect(demoStillAt(demoScript.length, AT)).toEqual(demoStillAt(0, AT));
  });
});
