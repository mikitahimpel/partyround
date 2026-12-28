import { describe, expect, it } from "@effect/vitest";

import { linksOf } from "./links.ts";

describe("linksOf", () => {
  it("builds the pairing and join links on the web origin", () => {
    const links = linksOf("https://partyround.day/");
    expect(links.pairUrlOf("K7 Q2")).toBe("https://partyround.day/app/pair?code=K7%20Q2");
    expect(links.joinUrlOf("ABCD")).toBe("https://partyround.day/join/ABCD");
  });

  it("builds the TV-linking page and its short address", () => {
    const links = linksOf("https://partyround.day");
    expect(links.linkUrlOf("ABC234")).toBe("https://partyround.day/app/link-tv?code=ABC234");
    expect(links.linkPage).toBe("https://partyround.day/tv");
  });
});
