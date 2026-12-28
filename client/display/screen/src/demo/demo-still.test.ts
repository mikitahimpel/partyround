import { describe, expect, it } from "@effect/vitest";

import { demoStillAt } from "./demo-display.ts";
import { demoScript } from "./demo-script.ts";

const AT = 1_000_000;

describe("demoStillAt", () => {
  it("builds the beat as it looks at the given time", () => {
    const pairing = demoStillAt(1, AT);
    expect(pairing._tag === "Pairing" && pairing.expiresAt).toBeGreaterThan(AT);
  });

  it("falls back to the first screen past the end of the script", () => {
    expect(demoStillAt(demoScript.length, AT)._tag).toBe("Starting");
  });
});
