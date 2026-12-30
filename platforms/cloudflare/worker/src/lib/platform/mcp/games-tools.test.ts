import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { mcpClientFor, principal, TEST_WEB } from "../../../test-support/mcp-harness";

const ALICE = principal("alice");

describe("list_games", () => {
  it.effect("lists every game with players, rules and a web link", () =>
    Effect.gen(function* () {
      const client = yield* mcpClientFor(ALICE);
      const result = yield* client.callTool({ name: "list_games", arguments: {} });

      expect(result.isError).toBe(false);
      const { games } = result.structuredContent as {
        games: Array<{ id: string; players: { min: number }; rules: string; link: string }>;
      };
      expect(games.map((game) => game.id)).toEqual(["who-am-i", "quiz", "signal", "board"]);
      const board = games.find((game) => game.id === "board");
      expect(board?.players.min).toBe(3);
      expect(board?.rules).toContain("# Board");
      expect(board?.link).toBe(`${TEST_WEB}/category-quiz-game`);
      const signal = games.find((game) => game.id === "signal");
      expect(signal?.players.min).toBe(3);
      expect(signal?.rules).toContain("# Signal");
      expect(signal?.link).toBe(`${TEST_WEB}/signal-word-game`);
    }).pipe(Effect.scoped),
  );

  it.effect("answers undeclared arguments with a tool error naming the field", () =>
    Effect.gen(function* () {
      const client = yield* mcpClientFor(ALICE);
      const result = yield* client.callTool({ name: "list_games", arguments: { gameId: 42 } });

      expect(result.isError).toBe(true);
      expect(JSON.stringify(result.content)).toContain("gameId");
    }).pipe(Effect.scoped),
  );

  it.effect("is hidden from a token without the read scope", () =>
    Effect.gen(function* () {
      const client = yield* mcpClientFor(principal("bob", []));
      const listed = yield* client.listTools();

      expect(listed.tools.map((tool) => tool.name)).not.toContain("list_games");
    }).pipe(Effect.scoped),
  );
});

describe("game rules resources", () => {
  it.effect("serves each game's rules as markdown", () =>
    Effect.gen(function* () {
      const client = yield* mcpClientFor(ALICE);
      const resources = yield* client.listResources();
      const read = yield* client.readResource({ uri: "partyround://games/quiz/rules" });

      expect(resources.resources.map((resource) => resource.uri)).toHaveLength(4);
      expect(read.contents[0]).toMatchObject({ mimeType: "text/markdown" });
    }).pipe(Effect.scoped),
  );
});

describe("prepare_game_night prompt", () => {
  it.effect("rulebooks Claude through the tools for the given audience", () =>
    Effect.gen(function* () {
      const client = yield* mcpClientFor(ALICE);
      const prompt = yield* client.getPrompt({
        name: "prepare_game_night",
        arguments: { audience: "a 20-person design team", nights: "3" },
      });
      const text = JSON.stringify(prompt.messages);

      expect(text).toContain("Prepare 3 PartyRound game night(s) for a 20-person design team");
      expect(text).toContain("list_games");
    }).pipe(Effect.scoped),
  );
});
