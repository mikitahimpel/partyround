import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import type { McpTest } from "effect/ai";
import {
  builtInSet,
  MAX_CONTESTANTS,
  MAX_SPECIALS_PER_ROUND,
  MIN_CONTESTANTS,
  type QuestionSet,
} from "@partyround/game-board";
import { gameIds } from "@partyround/games";
import { boardPack, fridayNight, quizPack } from "@partyround/server-library/testing";
import { mcpClientFor, mcpLibrary, principal, TEST_WEB } from "../../../test-support/mcp-harness";
import { owner } from "../../../test-support/fixtures";

// The games' built-in packs are listed for everyone; these checks are about an account's own.
const ownedOnly = (packs: ReadonlyArray<{ readonly source: string }>) =>
  packs.filter((pack) => pack.source !== "built-in");

// Board end to end through MCP: an assistant learns the game, writes a pack, edits it and plans
// a night with it, and never sees Signal, which Board replaced.

const OWNER = principal(owner.id);

type Client = Effect.Success<ReturnType<typeof McpTest.makeClient>>;

interface ToolOutcome {
  readonly isError: boolean;
  readonly data: any;
  readonly text: string;
}

const callTool = (client: Client, name: string, args: Record<string, unknown>) =>
  client.callTool({ name, arguments: args }).pipe(
    Effect.map((result): ToolOutcome => ({
      isError: result.isError === true,
      data: result.structuredContent,
      text: JSON.stringify(result.content),
    })),
  );

const withOwner = <A, E>(run: (client: Client) => Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const library = mcpLibrary([quizPack, boardPack], [fridayNight]);
    return yield* run(yield* mcpClientFor(OWNER, library));
  }).pipe(Effect.scoped);

const englishSet = builtInSet("en");

const boardDraft = (set: QuestionSet | unknown) => ({
  gameId: "board",
  title: "Pub board",
  language: "en",
  content: { set },
});

// Every question of round one marked as a gift: more specials than a round allows.
const crowdedSet = {
  ...englishSet,
  rounds: [
    {
      themes: englishSet.rounds[0].themes.map((theme) => ({
        ...theme,
        questions: theme.questions.map((question) => ({ ...question, special: "gift" })),
      })),
    },
    englishSet.rounds[1],
  ],
};

// The first theme of round one is a question short.
const shortSet = {
  ...englishSet,
  rounds: [
    {
      themes: englishSet.rounds[0].themes.map((theme, index) =>
        index === 0 ? { ...theme, questions: theme.questions.slice(1) } : theme,
      ),
    },
    englishSet.rounds[1],
  ],
};

describe("Board over MCP", () => {
  it.effect("lists Board with its rules, authoring guide and pack schema, and no Signal", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const { data } = yield* callTool(client, "list_games", {});
        const ids = data.games.map((game: { id: string }) => game.id);
        // The same list, in the same order, as every page of the web app shows.
        expect(ids).toEqual(gameIds);
        expect(ids).toContain("board");
        expect(ids).not.toContain("signal");
        const board = data.games.find((game: { id: string }) => game.id === "board");
        expect(board).toMatchObject({
          title: "Board",
          players: { min: MIN_CONTESTANTS, max: MAX_CONTESTANTS, host: "presents" },
          rulesResource: "partyround://games/board/rules",
          link: `${TEST_WEB}/category-quiz-game`,
        });
        expect(board.rules).toContain("Gift");
        expect(board.rules).toContain("Bid");
        expect(board.authoringGuide).toContain("1 to 3 rounds");
        expect(board.contentSchema.properties.set).toBeDefined();
        expect(JSON.stringify(board.contentSchema)).toContain("rounds");

        const rules = yield* client.readResource({ uri: "partyround://games/board/rules" });
        expect(JSON.stringify(rules.contents)).toContain("# Board");
        const resources = yield* client.listResources();
        expect(JSON.stringify(resources)).not.toContain("signal");
      }),
    ),
  );

  it.effect("names Board in the tools' input schemas, and not Signal", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const { tools } = yield* client.listTools();
        const inputs = JSON.stringify(
          tools
            .filter((tool) => ["create_pack", "create_game_night"].includes(tool.name))
            .map((tool) => tool.inputSchema),
        );
        expect(inputs).toContain('"board"');
        expect(inputs).not.toContain('"signal"');
      }),
    ),
  );

  it.effect("saves a Board pack, marked as made through MCP", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const created = yield* callTool(client, "create_pack", { pack: boardDraft(englishSet) });
        expect(created.isError).toBe(false);
        expect(created.data.pack).toMatchObject({ gameId: "board", source: "mcp" });
        const listed = yield* callTool(client, "list_packs", { gameId: "board" });
        expect(ownedOnly(listed.data.packs)).toHaveLength(2);
      }),
    ),
  );

  it.effect("refuses a Board pack with too many specials or a theme short of questions", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const crowded = yield* callTool(client, "create_pack", { pack: boardDraft(crowdedSet) });
        expect(crowded.isError).toBe(true);
        expect(crowded.text).toContain(`at most ${MAX_SPECIALS_PER_ROUND} special questions`);

        const short = yield* callTool(client, "create_pack", { pack: boardDraft(shortSet) });
        expect(short.isError).toBe(true);
        expect(short.text).toContain("needs 5 questions");
      }),
    ),
  );

  it.effect("saves a Board pack of 3 themes × 3 questions in one round, with no final", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const { final: _final, ...withoutFinal } = englishSet;
        const small = {
          ...withoutFinal,
          rounds: [
            {
              themes: englishSet.rounds[0].themes.slice(0, 3).map((theme) => ({
                ...theme,
                questions: theme.questions.slice(0, 3),
              })),
            },
          ],
        };
        const created = yield* callTool(client, "create_pack", { pack: boardDraft(small) });
        expect(created.isError).toBe(false);
        expect(created.data.pack.content.set.rounds).toHaveLength(1);
        expect(created.data.pack.content.set.final).toBeUndefined();
      }),
    ),
  );

  it.effect("updates a Board pack and checks the new content", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const renamed = { ...boardDraft(englishSet), title: "Friday board" };
        const updated = yield* callTool(client, "update_pack", { id: boardPack.id, pack: renamed });
        expect(updated.isError).toBe(false);
        expect(updated.data.pack).toMatchObject({ id: boardPack.id, title: "Friday board" });

        const broken = yield* callTool(client, "update_pack", {
          id: boardPack.id,
          pack: boardDraft(crowdedSet),
        });
        expect(broken.isError).toBe(true);
      }),
    ),
  );

  it.effect("plans a night with a saved Board pack and a new one inline", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const { gameId: _gameId, ...newPack } = boardDraft(builtInSet("ru"));
        const result = yield* callTool(client, "create_game_night", {
          title: "Quiz night",
          rounds: [
            { gameId: "board", packId: boardPack.id },
            { gameId: "board", newPack: { ...newPack, language: "ru" } },
          ],
        });
        expect(result.isError).toBe(false);
        const { night, newPacks } = result.data;
        expect(night.rounds.map((round: { gameId: string }) => round.gameId)).toEqual([
          "board",
          "board",
        ]);
        expect(newPacks).toHaveLength(1);
        expect(newPacks[0]).toMatchObject({ gameId: "board", source: "mcp" });
      }),
    ),
  );

  it.effect("refuses Signal everywhere a game is named", () =>
    withOwner((client) =>
      Effect.gen(function* () {
        const signalPack = { gameId: "signal", title: "Deck", language: "en", content: {} };
        expect((yield* callTool(client, "create_pack", { pack: signalPack })).isError).toBe(true);
        expect((yield* callTool(client, "list_packs", { gameId: "signal" })).isError).toBe(true);
        const night = yield* callTool(client, "create_game_night", {
          title: "Old night",
          rounds: [{ gameId: "signal", packId: boardPack.id }],
        });
        expect(night.isError).toBe(true);
      }),
    ),
  );
});
