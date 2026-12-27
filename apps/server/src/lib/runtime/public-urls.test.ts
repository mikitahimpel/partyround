import { describe, expect, it } from "vitest";
import { publicUrlsFrom } from "./public-urls";

describe("publicUrlsFrom", () => {
  it("derives the API, MCP and web URLs from the public auth URL", () => {
    const urls = publicUrlsFrom("https://partyround.app/api/auth");

    expect(urls).toMatchObject({
      auth: "https://partyround.app/api/auth",
      authPath: "/api/auth",
      api: "https://partyround.app/api",
      web: "https://partyround.app",
      mcpResource: "https://partyround.app/api/mcp",
      mcpResourceMetadata: "https://partyround.app/.well-known/oauth-protected-resource/api/mcp",
      consentPage: "https://partyround.app/oauth/consent",
    });
  });

  it("puts auth behind the web app's /api proxy when only the origin is configured", () => {
    expect(publicUrlsFrom("https://partyround.app/").auth).toBe("https://partyround.app/api/auth");
  });
});
