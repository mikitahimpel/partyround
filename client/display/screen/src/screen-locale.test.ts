import { describe, expect, it } from "@effect/vitest";

import { screenLocaleOf } from "./games.ts";

describe("screenLocaleOf", () => {
  it("speaks the room's language, whatever language its game's pack is in", () => {
    expect(screenLocaleOf("ru", "en")).toBe("ru");
    expect(screenLocaleOf("en", "ru")).toBe("en");
  });

  it("falls back to the device for a room that names no language", () => {
    expect(screenLocaleOf(undefined, "ru")).toBe("ru");
  });
});
