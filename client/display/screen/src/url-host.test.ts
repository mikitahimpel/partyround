import { describe, expect, it } from "@effect/vitest";

import { hostOf } from "./url-host.ts";

describe("hostOf", () => {
  it("keeps only the host of a link", () => {
    expect(hostOf("https://partyround.app/join/ABCD")).toBe("partyround.app");
    expect(hostOf("http://localhost:5173/app/pair?code=K7Q2")).toBe("localhost:5173");
  });
});
