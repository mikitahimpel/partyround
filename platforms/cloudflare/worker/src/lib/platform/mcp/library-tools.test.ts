import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import type { McpTest } from "effect/ai";
import {
  mcpClientFor,
  mcpLibrary,
  principal,
  STARTED_ROOM_CODE,
  TEST_WEB,
} from "../../../test-support/mcp-harness";
import { otherUser, owner } from "../../../test-support/fixtures";
import { boardPack, fridayNight, quizPack, rolesPack } from "@partyround/server-library/testing";
import { LIBRARY_READ_SCOPE } from "@partyround/protocol-auth";

// The games' built-in packs are listed for everyone; these checks are about an account's own.
const ownedOnly = (packs: ReadonlyArray<{ readonly source: string }>) =>
  packs.filter((pack) => pack.source !== "built-in");

const OWNER = principal(owner.id);
const OTHER = principal(otherUser.id);
const TOO_LONG_TITLE = "x".repeat(81);

type Client = Effect.Success<ReturnType<typeof McpTest.makeClient>>;
type Call = (name: string, args: Record<string, unknown>) => Effect.Effect<ToolOutcome, unknown>;

interface ToolOutcome {
  readonly isError: boolean;
  readonly data: any;
  readonly text: string;
}

const callerOf =
  (client: Client): Call =>
  (name, args) =>
    client.callTool({ name, arguments: args }).pipe(
      Effect.map((result) => ({
        isError: result.isError === true,
        data: result.structuredContent,
        text: JSON.stringify(result.content),
      })),
    );

// Each test gets a fresh library seeded with the owner's three packs and one night.
const asUsers = <A, E>(run: (owner: Call, other: Call) => Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const library = mcpLibrary([rolesPack, quizPack, boardPack], [fridayNight]);
    const ownerClient = yield* mcpClientFor(OWNER, library);
    const otherClient = yield* mcpClientFor(OTHER, library);
    return yield* run(callerOf(ownerClient), callerOf(otherClient));
  }).pipe(Effect.scoped);

const villains = {
  gameId: "who-am-i",
  title: "Villains",
  language: "en",
  content: { roles: [{ name: "Joker" }, { name: "Bane" }, { name: "Riddler" }] },
};

const nineOptions = Array.from({ length: 9 }, (_, index) => ({
  id: `o${index}`,
  label: `${index}`,
}));

const crowdedQuiz = {
  gameId: "quiz",
  title: "Too many options",
  language: "en",
  content: {
    questions: [
      {
        id: "q1",
        question: "Pick one",
        controlType: "single-select",
        options: nineOptions,
        correctAnswers: ["o1"],
        difficulty: "easy",
      },
    ],
  },
};

describe("list_packs", () => {
  it.effect("lists the owner's packs, optionally for one game, with links", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const all = yield* asOwner("list_packs", {});
        const quiz = yield* asOwner("list_packs", { gameId: "quiz" });

        expect(ownedOnly(all.data.packs)).toHaveLength(3);
        expect(ownedOnly(quiz.data.packs)).toEqual([
          {
            id: quizPack.id,
            gameId: "quiz",
            title: "Pub quiz",
            language: "en",
            source: "manual",
            items: { count: 1, unit: "questions" },
            link: `${TEST_WEB}/app/library/${quizPack.id}`,
          },
        ]);
      }),
    ),
  );

  it.effect("rejects an unknown game naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("list_packs", { gameId: "chess" });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("gameId");
      }),
    ),
  );

  it.effect("shows another user nothing of the owner's", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("list_packs", {});
        expect(ownedOnly(result.data.packs)).toEqual([]);
      }),
    ),
  );
});

describe("get_pack", () => {
  it.effect("returns a pack with its content and link", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("get_pack", { id: rolesPack.id });
        expect(result.data.pack.content).toEqual(rolesPack.content);
        expect(result.data.link).toBe(`${TEST_WEB}/app/library/${rolesPack.id}`);
      }),
    ),
  );

  it.effect("rejects an empty id naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("get_pack", { id: "" });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("id");
      }),
    ),
  );

  it.effect("answers another user's pack as missing", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("get_pack", { id: rolesPack.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain(`No pack \\"${rolesPack.id}\\" in this account`);
      }),
    ),
  );
});

describe("create_pack", () => {
  it.effect("saves a pack marked as made through MCP", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("create_pack", { pack: villains });
        expect(result.isError).toBe(false);
        expect(result.data.pack).toMatchObject({ title: "Villains", source: "mcp" });
        expect(result.data.link).toBe(`${TEST_WEB}/app/library/${result.data.pack.id}`);
        const roles = (yield* asOwner("list_packs", { gameId: "who-am-i" })).data.packs;
        expect(ownedOnly(roles)).toHaveLength(2);
      }),
    ),
  );

  it.effect("rejects content over a game's limit naming the field and the limit", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("create_pack", { pack: crowdedQuiz });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("questions");
        expect(result.text).toContain("options");
        expect(result.text).toContain("8");
      }),
    ),
  );

  it.effect("saves into the caller's own library only", () =>
    asUsers((asOwner, asOther) =>
      Effect.gen(function* () {
        yield* asOther("create_pack", { pack: villains });
        expect(ownedOnly((yield* asOther("list_packs", {})).data.packs)).toHaveLength(1);
        expect(ownedOnly((yield* asOwner("list_packs", {})).data.packs)).toHaveLength(3);
      }),
    ),
  );
});

describe("update_pack", () => {
  it.effect("replaces a pack's title and content", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("update_pack", { id: rolesPack.id, pack: villains });
        expect(result.data.pack).toMatchObject({ id: rolesPack.id, title: "Villains" });
      }),
    ),
  );

  it.effect("rejects a title over the limit naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const pack = { ...villains, title: TOO_LONG_TITLE };
        const result = yield* asOwner("update_pack", { id: rolesPack.id, pack });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("title");
        expect(result.text).toContain("80");
      }),
    ),
  );

  it.effect("refuses to move a pack to another game", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("update_pack", { id: quizPack.id, pack: villains });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("A pack keeps the game it was made for");
      }),
    ),
  );

  it.effect("answers another user's pack as missing", () =>
    asUsers((asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("update_pack", { id: rolesPack.id, pack: villains });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No pack");
        expect((yield* asOwner("get_pack", { id: rolesPack.id })).data.pack.title).toBe("Heroes");
      }),
    ),
  );
});

describe("delete_pack", () => {
  it.effect("deletes a pack no night plays", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const created = yield* asOwner("create_pack", { pack: villains });
        const result = yield* asOwner("delete_pack", { id: created.data.pack.id });
        expect(result.data).toEqual({
          deleted: created.data.pack.id,
          link: `${TEST_WEB}/app/library`,
        });
        expect((yield* asOwner("get_pack", { id: created.data.pack.id })).isError).toBe(true);
      }),
    ),
  );

  it.effect("refuses a pack a game night plays", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("delete_pack", { id: quizPack.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("take it out of the night first");
      }),
    ),
  );

  it.effect("rejects a missing id naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("delete_pack", {});
        expect(result.isError).toBe(true);
        expect(result.text).toContain("id");
      }),
    ),
  );

  it.effect("answers another user's pack as missing", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("delete_pack", { id: rolesPack.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No pack");
      }),
    ),
  );
});

describe("duplicate_pack", () => {
  it.effect("copies a pack under a new id", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("duplicate_pack", { id: rolesPack.id });
        expect(result.data.pack.id).not.toBe(rolesPack.id);
        expect(result.data.pack.title).toBe("Heroes (copy)");
      }),
    ),
  );

  it.effect("rejects an id over the limit naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("duplicate_pack", { id: "x".repeat(65) });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("id");
      }),
    ),
  );

  it.effect("answers another user's pack as missing", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("duplicate_pack", { id: rolesPack.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No pack");
      }),
    ),
  );
});

describe("list_game_nights", () => {
  it.effect("lists the owner's nights with their games and links", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("list_game_nights", {});
        expect(result.data.nights).toEqual([
          {
            id: fridayNight.id,
            title: "Friday",
            games: ["quiz", "board", "who-am-i"],
            link: `${TEST_WEB}/app/nights/${fridayNight.id}`,
          },
        ]);
      }),
    ),
  );

  it.effect("rejects undeclared arguments naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("list_game_nights", { ownerId: owner.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("ownerId");
      }),
    ),
  );

  it.effect("shows another user nothing of the owner's", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        expect((yield* asOther("list_game_nights", {})).data.nights).toEqual([]);
      }),
    ),
  );
});

describe("get_game_night", () => {
  it.effect("returns the rounds in order with links to their packs", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("get_game_night", { id: fridayNight.id });
        expect(result.data.rounds[1]).toEqual({
          gameId: "board",
          packId: boardPack.id,
          packLink: `${TEST_WEB}/app/library/${boardPack.id}`,
        });
      }),
    ),
  );

  it.effect("rejects an empty id naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("get_game_night", { id: "" });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("id");
      }),
    ),
  );

  it.effect("answers another user's night as missing", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("get_game_night", { id: fridayNight.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No game night");
      }),
    ),
  );
});

describe("create_game_night", () => {
  it.effect("saves a night from saved packs and new packs inline", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const { gameId: _gameId, ...newPack } = villains;
        const result = yield* asOwner("create_game_night", {
          title: "Team night",
          date: "2027-01-15T19:00:00.000Z",
          notes: "Snacks at seven",
          rounds: [
            { gameId: "quiz", packId: quizPack.id },
            { gameId: "who-am-i", newPack },
          ],
        });

        expect(result.isError).toBe(false);
        const { night, newPacks } = result.data;
        expect(night).toMatchObject({ title: "Team night", date: "2027-01-15T19:00:00.000Z" });
        expect(newPacks).toHaveLength(1);
        expect(newPacks[0]).toMatchObject({ gameId: "who-am-i", source: "mcp" });
        expect(night.rounds[1].packId).toBe(newPacks[0].id);
        expect(night.link).toBe(`${TEST_WEB}/app/nights/${night.id}`);
      }),
    ),
  );

  it.effect("rejects a night without rounds naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("create_game_night", { title: "Empty", rounds: [] });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("rounds");
      }),
    ),
  );

  it.effect("refuses another user's pack in a round", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("create_game_night", {
          title: "Borrowed",
          rounds: [{ gameId: "quiz", packId: quizPack.id }],
        });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("Round 1: pack not found");
      }),
    ),
  );
});

describe("update_game_night", () => {
  it.effect("replaces a night's title and rounds", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("update_game_night", {
          id: fridayNight.id,
          title: "Saturday",
          rounds: [{ gameId: "who-am-i", packId: rolesPack.id }],
        });
        expect(result.data.night).toMatchObject({ id: fridayNight.id, title: "Saturday" });
        expect(result.data.night.rounds).toHaveLength(1);
      }),
    ),
  );

  it.effect("rejects a date that isn't ISO 8601 naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("update_game_night", {
          id: fridayNight.id,
          title: "Saturday",
          date: "next friday",
          rounds: [{ gameId: "who-am-i", packId: rolesPack.id }],
        });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("date");
      }),
    ),
  );

  it.effect("answers another user's night as missing and saves none of its new packs", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const { gameId: _gameId, ...newPack } = villains;
        const result = yield* asOther("update_game_night", {
          id: fridayNight.id,
          title: "Mine now",
          rounds: [{ gameId: "who-am-i", newPack }],
        });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No game night");
        expect(ownedOnly((yield* asOther("list_packs", {})).data.packs)).toEqual([]);
      }),
    ),
  );
});

describe("delete_game_night", () => {
  it.effect("deletes a night and keeps its packs", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("delete_game_night", { id: fridayNight.id });
        expect(result.data).toEqual({ deleted: fridayNight.id, link: `${TEST_WEB}/app/nights` });
        expect((yield* asOwner("list_game_nights", {})).data.nights).toEqual([]);
        expect(ownedOnly((yield* asOwner("list_packs", {})).data.packs)).toHaveLength(3);
      }),
    ),
  );

  it.effect("rejects a missing id naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("delete_game_night", {});
        expect(result.isError).toBe(true);
        expect(result.text).toContain("id");
      }),
    ),
  );

  it.effect("answers another user's night as missing", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("delete_game_night", { id: fridayNight.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No game night");
      }),
    ),
  );
});

describe("start_game_night", () => {
  it.effect("opens a room and returns its code with host, player and TV links", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("start_game_night", { id: fridayNight.id });
        expect(result.data).toEqual({
          code: STARTED_ROOM_CODE,
          hostLink: `${TEST_WEB}/app/room/${STARTED_ROOM_CODE}`,
          joinLink: `${TEST_WEB}/join/${STARTED_ROOM_CODE}`,
          tvLink: `${TEST_WEB}/display`,
          night: `${TEST_WEB}/app/nights/${fridayNight.id}`,
        });
      }),
    ),
  );

  it.effect("rejects a non-string id naming the field", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const result = yield* asOwner("start_game_night", { id: 7 });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("id");
      }),
    ),
  );

  it.effect("answers another user's night as missing", () =>
    asUsers((_asOwner, asOther) =>
      Effect.gen(function* () {
        const result = yield* asOther("start_game_night", { id: fridayNight.id });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No game night");
      }),
    ),
  );
});

describe("check_questions", () => {
  const paris = { question: "What is the capital of France?", answer: "Paris" };
  const madrid = { question: "What is the capital of Spain?", answer: "Madrid" };

  it.effect("finds a question the owner saved in a pack, and only for the owner", () =>
    asUsers((asOwner, asOther) =>
      Effect.gen(function* () {
        const pack = {
          gameId: "quiz",
          title: "Capitals",
          language: "en",
          content: {
            questions: [
              {
                id: "q1",
                question: paris.question,
                controlType: "text-input",
                options: [],
                correctAnswers: ["Paris"],
                difficulty: "easy",
                category: "Cities",
              },
            ],
          },
        };
        expect((yield* asOwner("create_pack", { pack })).isError).toBe(false);
        const checked = yield* asOwner("check_questions", { questions: [madrid, paris] });
        expect(checked.isError).toBe(false);
        expect(checked.data).toEqual({
          repeats: [{ index: 1, reason: "same-question", repeats: paris.question }],
          avoid: { themes: ["Cities"], answers: ["Paris"] },
        });
        const theirs = yield* asOther("check_questions", { questions: [paris] });
        expect(theirs.data.repeats).toEqual([]);
      }),
    ),
  );

  it.effect("refuses an empty list", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        expect((yield* asOwner("check_questions", { questions: [] })).isError).toBe(true);
      }),
    ),
  );
});

describe("library tool scopes", () => {
  it.effect("offers a read-only token the read tools and none of the write tools", () =>
    Effect.gen(function* () {
      const client = yield* mcpClientFor(principal(owner.id, [LIBRARY_READ_SCOPE]));
      const names = (yield* client.listTools()).tools.map((tool) => tool.name);

      expect(names).toEqual(
        expect.arrayContaining([
          "list_packs",
          "get_pack",
          "list_game_nights",
          "get_game_night",
          "check_questions",
        ]),
      );
      expect(names).not.toContain("create_pack");
      expect(names).not.toContain("start_game_night");
    }).pipe(Effect.scoped),
  );
});
