import { describe, expect, it } from "vitest";
import { canonicalUrlOf } from "./canonical-host";

describe("canonicalUrlOf", () => {
  it("sends www to the apex domain with the path and query kept", () => {
    const url = new URL("https://www.partyround.day/join/ABCD?lang=ru");
    expect(canonicalUrlOf(url)?.href).toBe("https://partyround.day/join/ABCD?lang=ru");
  });

  it("serves the canonical and workers.dev hosts as they are", () => {
    expect(canonicalUrlOf(new URL("https://partyround.day/"))).toBeUndefined();
    expect(canonicalUrlOf(new URL("https://partyround.gimpelllll.workers.dev/"))).toBeUndefined();
  });
});
