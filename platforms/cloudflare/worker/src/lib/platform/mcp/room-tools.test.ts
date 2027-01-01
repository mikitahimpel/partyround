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

type Client = Effect.Success<ReturnType<typeof McpTest.makeClient>>;

interface ToolOutcome {
  readonly isError: boolean;
  readonly data: any;
  readonly text: string;
}

type Call = (name: string, args: Record<string, unknown>) => Effect.Effect<ToolOutcome, unknown>;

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

const asUsers = <A, E>(run: (owner: Call, other: Call) => Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const library = mcpLibrary([rolesPack, quizPack, boardPack], [fridayNight]);
    const ownerClient = yield* mcpClientFor(principal(owner.id), library);
    const otherClient = yield* mcpClientFor(principal(otherUser.id), library);
    return yield* run(callerOf(ownerClient), callerOf(otherClient));
  }).pipe(Effect.scoped);

const villains = {
  title: "Villains",
  language: "en",
  content: { roles: [{ name: "Joker" }, { name: "Bane" }, { name: "Riddler" }] },
};

const gamesOf = (room: { readonly queue: ReadonlyArray<{ readonly gameId: string }> }) =>
  room.queue.map((game) => game.gameId);

describe("room tools", () => {
  it.effect("creates a room with its games queued, a new pack saved to the library first", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const created = yield* asOwner("create_room", {
          name: "Friday",
          language: "ru",
          games: [
            { gameId: "quiz", packId: quizPack.id },
            { gameId: "who-am-i", newPack: villains },
          ],
        });
        expect(created.isError).toBe(false);
        expect(created.data.room).toMatchObject({
          code: STARTED_ROOM_CODE,
          name: "Friday",
          gamesPlayed: 0,
          hostLink: `${TEST_WEB}/app/room/${STARTED_ROOM_CODE}`,
        });
        expect(created.data.room.currentGame).toBeUndefined();
        expect(gamesOf(created.data.room)).toEqual(["quiz", "who-am-i"]);
        expect(created.data.newPacks.map((pack: { title: string }) => pack.title)).toEqual([
          "Villains",
        ]);
      }),
    ),
  );

  it.effect("queues, reorders, removes and starts the room's next game", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const created = yield* asOwner("create_room", { name: "Friday" });
        const code = created.data.room.code;
        yield* asOwner("queue_game", { code, game: { gameId: "quiz", packId: quizPack.id } });
        const queued = yield* asOwner("queue_game", {
          code,
          game: { gameId: "board", packId: boardPack.id },
        });
        const [quiz, board] = queued.data.room.queue;
        const reordered = yield* asOwner("reorder_queue", { code, ids: [board.id, quiz.id] });
        expect(gamesOf(reordered.data)).toEqual(["board", "quiz"]);
        const started = yield* asOwner("start_next", { code });
        expect(started.data).toMatchObject({ currentGame: "board" });
        expect(gamesOf(started.data)).toEqual(["quiz"]);
        const removed = yield* asOwner("remove_queued_game", { code, id: quiz.id });
        expect(gamesOf(removed.data)).toEqual([]);
      }),
    ),
  );

  it.effect("refuses a pack made for another game", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const created = yield* asOwner("create_room", { name: "Friday" });
        const result = yield* asOwner("queue_game", {
          code: created.data.room.code,
          game: { gameId: "board", packId: quizPack.id },
        });
        expect(result.isError).toBe(true);
      }),
    ),
  );

  it.effect("answers another user's room as missing", () =>
    asUsers((asOwner, asOther) =>
      Effect.gen(function* () {
        const created = yield* asOwner("create_room", { name: "Friday" });
        const result = yield* asOther("get_room", { code: created.data.room.code });
        expect(result.isError).toBe(true);
        expect(result.text).toContain("No room");
      }),
    ),
  );
});
