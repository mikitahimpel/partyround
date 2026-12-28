import { describe, expect, it } from "vitest";
import { googleReturnUrls } from "./google-return";

describe("googleReturnUrls", () => {
  it("returns to the Google landing page on the same origin, keeping the destination", () => {
    const urls = googleReturnUrls("https://partyround.day", "/app/room/create");

    expect(urls.callbackURL).toBe(
      "https://partyround.day/login/google?redirectTo=%2Fapp%2Froom%2Fcreate",
    );
    expect(urls.errorCallbackURL).toBe(
      "https://partyround.day/login?error=google&redirectTo=%2Fapp%2Froom%2Fcreate",
    );
  });

  it("never sends the user to another site after Google", () => {
    const urls = googleReturnUrls("https://partyround.day", "https://evil.example/");

    const redirectTo = new URL(urls.callbackURL).searchParams.get("redirectTo") ?? "";
    expect(redirectTo.startsWith("/")).toBe(true);
    expect(redirectTo.startsWith("//")).toBe(false);
  });
});
