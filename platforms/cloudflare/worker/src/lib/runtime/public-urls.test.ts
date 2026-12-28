import { describe, expect, it } from "vitest";
import { publicUrlsFrom } from "./public-urls";

describe("publicUrlsFrom", () => {
  it("derives the API, MCP and web URLs from the public auth URL", () => {
    const urls = publicUrlsFrom("https://partyround.day/api/auth");

    expect(urls).toMatchObject({
      auth: "https://partyround.day/api/auth",
      authPath: "/api/auth",
      api: "https://partyround.day/api",
      web: "https://partyround.day",
      mcpResource: "https://partyround.day/api/mcp",
      mcpResourceMetadata: "https://partyround.day/.well-known/oauth-protected-resource/api/mcp",
      consentPage: "https://partyround.day/oauth/consent",
    });
  });

  it("puts auth behind the web app's /api proxy when only the origin is configured", () => {
    expect(publicUrlsFrom("https://partyround.day/").auth).toBe("https://partyround.day/api/auth");
  });
});
