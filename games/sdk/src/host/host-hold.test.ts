import { describe, expect, it } from "vitest";
import {
  heldControl,
  hostGameStep,
  isHeld,
  isTooSoon,
  primaryControl,
  secondaryControl,
} from "./host-control";

const LABEL = { en: "Next", ru: "Дальше" };
const UNTIL = 10_000;

describe("a held control", () => {
  const next = primaryControl("next", LABEL, hostGameStep({ _tag: "Next" }));
  const skip = hostGameStep({ _tag: "Next", early: true });

  it("is plain until a moment asks for a hold", () => {
    expect(next.hold).toBeNull();
    expect(secondaryControl("end", LABEL, hostGameStep({ _tag: "End" })).hold).toBeNull();
    expect(heldControl(next, undefined, skip)).toBe(next);
  });

  it("counts down until the hold ends, and carries the early step for a long press", () => {
    const held = heldControl(next, UNTIL, skip);
    expect(held.hold).toEqual({ until: UNTIL, skip });
    expect(isHeld(held, UNTIL - 1)).toBe(true);
    expect(isHeld(held, UNTIL)).toBe(false);
    expect(isHeld(next, 0)).toBe(false);
  });
});

describe("a step sent during a hold", () => {
  it("is too soon only before the hold ends and when not marked early", () => {
    expect(isTooSoon(UNTIL, undefined, UNTIL - 1)).toBe(true);
    expect(isTooSoon(UNTIL, false, UNTIL - 1)).toBe(true);
    expect(isTooSoon(UNTIL, true, UNTIL - 1)).toBe(false);
    expect(isTooSoon(UNTIL, undefined, UNTIL)).toBe(false);
    expect(isTooSoon(undefined, undefined, 0)).toBe(false);
  });
});
