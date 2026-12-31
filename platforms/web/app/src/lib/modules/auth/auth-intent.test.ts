import { describe, expect, it } from "vitest";
import { buildSessionEndedHref, isSessionEnded, parseAuthRedirect } from "./auth-intent";

describe("auth-intent", () => {
  it.each([
    ["protocol-relative URL", "//evil.test/app"],
    ["absolute URL", "https://evil.test/app"],
    ["non-app path", "/settings"],
    ["backslash-normalized host", "/\\evil.test"],
    ["backslash-normalized app path", "/app\\dashboard"],
    ["encoded backslash app path", "/app/%5Cdashboard"],
  ])("rejects %s", (_label, redirectTo) => {
    expect(parseAuthRedirect(redirectTo)).toBe(null);
  });

  it("preserves search and hash for safe app paths", () => {
    expect(parseAuthRedirect("/app/room/create?mode=quiz#setup")).toBe(
      "/app/room/create?mode=quiz#setup",
    );
  });

  it("sends an ended session to sign-in with the reason and the way back", () => {
    const href = buildSessionEndedHref("/app/room/create?mode=quiz");
    const url = new URL(href, "https://partyround.day");
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("redirectTo")).toBe("/app/room/create?mode=quiz");
    expect(isSessionEnded(url.searchParams)).toBe(true);
    expect(buildSessionEndedHref("https://evil.test")).toBe("/login?reason=session-ended");
    expect(isSessionEnded(new URLSearchParams())).toBe(false);
  });
});
