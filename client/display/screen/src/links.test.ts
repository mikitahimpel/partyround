import { describe, expect, it } from "@effect/vitest";

import { linksOf } from "./links.ts";

describe("linksOf", () => {
  it("builds the pairing and join links on the web origin", () => {
    const links = linksOf("https://partyround.app/");
    expect(links.pairUrlOf("K7 Q2")).toBe("https://partyround.app/app/pair?code=K7%20Q2");
    expect(links.joinUrlOf("ABCD")).toBe("https://partyround.app/join/ABCD");
  });
});
