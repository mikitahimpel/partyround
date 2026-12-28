import { describe, expect, it } from "vitest";
import { googleFailureOf, googleReturnUrls } from "./google-return";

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

describe("googleFailureOf", () => {
  it("tells an address that already has a password account from other failures", () => {
    const existing = new URLSearchParams("error=google&error=account_not_linked");
    const other = new URLSearchParams("error=google&error=access_denied");

    expect(googleFailureOf(existing)).toBe("existing-account");
    expect(googleFailureOf(other)).toBe("failed");
    expect(googleFailureOf(new URLSearchParams("redirectTo=%2Fapp"))).toBeNull();
  });
});
