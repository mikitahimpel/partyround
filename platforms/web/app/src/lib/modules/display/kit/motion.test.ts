import { describe, expect, it } from "vitest";
import { celebrateIn, delayOf, itemIn } from "./motion";

describe("delayOf", () => {
  it("keeps a stagger as it is", () => {
    expect(delayOf(240)).toBe(240);
  });

  it("turns a negative delay into none", () => {
    expect(delayOf(-120)).toBe(0);
  });

  it("turns the empty object Svelte passes for a bare directive into none", () => {
    expect(delayOf({})).toBe(0);
    expect(delayOf(undefined)).toBe(0);
    expect(delayOf(Number.NaN)).toBe(0);
  });
});

describe("display transitions", () => {
  const node = document.createElement("div");

  it("never hand animate() a negative or unreadable delay", () => {
    const bare = {} as unknown as number;
    expect(itemIn(node, bare).delay).toBe(0);
    expect(itemIn(node, -50).delay).toBe(0);
    expect(celebrateIn(node, -500).delay).toBe(0);
    expect(celebrateIn(node, 500).delay).toBe(500);
  });
});
