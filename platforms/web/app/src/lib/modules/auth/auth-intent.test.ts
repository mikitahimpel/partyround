import { describe, expect, it } from "vitest";
import { parseAuthRedirect } from "./auth-intent";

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
});
