import { describe, expect, it } from "vitest";
import { getAuthTrustedOrigins } from "./auth-adapter";

describe("getAuthTrustedOrigins", () => {
  it("includes the Cloudflare dev web origin for browser auth requests", () => {
    expect(getAuthTrustedOrigins()).toContain("https://partyround.gimpelllll.workers.dev");
  });

  it("does not trust localhost by default in production", () => {
    expect(getAuthTrustedOrigins()).not.toContain("http://localhost:5173");
    expect(getAuthTrustedOrigins()).not.toContain("http://localhost:5179");
  });

  it("includes local app origins when the configured auth URL is local", () => {
    const origins = getAuthTrustedOrigins({ BETTER_AUTH_URL: "http://localhost:5173" });

    expect(origins).toContain("http://localhost:5173");
    expect(origins).toContain("http://localhost:5179");
  });

  it("normalizes configured origins and removes duplicates", () => {
    const origins = getAuthTrustedOrigins({
      BETTER_AUTH_URL: "https://partyround.app/auth",
      BETTER_AUTH_TRUSTED_ORIGINS: "https://partyround.app/, http://localhost:5179/",
    });

    expect(origins.filter((origin) => origin === "https://partyround.app")).toHaveLength(1);
    expect(origins).toContain("http://localhost:5179");
  });
});
