import { describe, expect, test } from "vitest";
import { claudeCodeCommand, examplePrompts, mcpUrlFor } from "./claude-connect";

describe("connecting Claude", () => {
  test("the MCP server shares the site's origin, as the web app proxies /api", () => {
    expect(mcpUrlFor("https://partyround.day")).toBe("https://partyround.day/api/mcp");
  });

  test("Claude Code adds the server over HTTP under the name the page tells people to pick", () => {
    expect(claudeCodeCommand("https://partyround.day/api/mcp")).toBe(
      "claude mcp add --transport http partyround https://partyround.day/api/mcp",
    );
  });

  test("offers a handful of distinct example requests", () => {
    const prompts = examplePrompts();
    expect(new Set(prompts).size).toBe(prompts.length);
    expect(prompts.length).toBeGreaterThanOrEqual(4);
    // They fill a two-column grid, so an odd one would sit alone beside an empty half.
    expect(prompts.length % 2).toBe(0);
  });
});
