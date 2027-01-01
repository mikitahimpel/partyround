import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { emptyRoomMeta, START_COUNTDOWN_MS } from "@partyround/game-sdk";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { announceChange, forgetGames, receiveRoomAction } from "./room-meta-sync";
import { startSession } from "./room-setup";
import { RoomStore } from "./room-store";
import { connect, disconnect, fireDueTimers, receive } from "./ws-handler";

const ROOM = room({ mode: "who-am-i" });
const opening = { mode: ROOM.mode, settings: ROOM.settings };
const admission = { ownerId: "ana", roomStatus: ROOM.status, maxPlayers: ROOM.maxPlayers };

const arrive = (playerId: string) =>
  connect(opening, { playerId, name: playerId.toUpperCase(), ...admission });

const rooms = (outbox: ReadonlyArray<unknown>) =>
  outbox.filter((message) => (message as { _tag: string })._tag === "Room") as ReadonlyArray<{
    readonly room: {
      readonly members: ReadonlyArray<{ playerId: string; presence: string }>;
      readonly game?: { gameId: string; phase: string };
    };
  }>;

describe("the room beside its games", () => {
  it("tells clients of protocol 2 who is in the room, and never clients of protocol 1", async () => {
    // ana and the old TV speak protocol 1; ben and the new TV speak protocol 2.
    const host = makeRoomHost(["ana", "ben"], ["old-tv", "new-tv"], ["ben", "new-tv"]);
    await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        yield* arrive("ben");
        yield* disconnect("ana");
      }),
    );
    expect(rooms(host.outbox.get("ana") ?? [])).toEqual([]);
    expect(rooms(host.outbox.get("old-tv") ?? [])).toEqual([]);
    for (const viewer of ["ben", "new-tv"]) {
      const last = rooms(host.outbox.get(viewer) ?? []).at(-1);
      expect(last?.room.members).toMatchObject([
        { playerId: "ana", presence: "offline" },
        { playerId: "ben", presence: "online" },
      ]);
    }
  });

  it("names the game on the table as the room moves from game to game", async () => {
    const host = makeRoomHost(["ana"], [], ["ana"]);
    await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        yield* startSession({ opening: { ...opening, mode: "quiz" } });
      }),
    );
    const last = rooms(host.outbox.get("ana") ?? []).at(-1);
    expect(last?.room.game).toEqual({ gameId: "quiz", phase: "Lobby" });
    expect(last?.room.members).toMatchObject([{ playerId: "ana" }]);
  });

  it("keeps its members when the idle room forgets its game", async () => {
    const host = makeRoomHost(["ana"]);
    const kept = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        const store = yield* RoomStore;
        // Stands in for the Durable Object's deleteAll, which takes the room's table with it.
        yield* forgetGames(store.saveMeta(emptyRoomMeta).pipe(Effect.orDie));
        return yield* store.loadMeta();
      }),
    );
    const meta = Option.getOrThrow(kept);
    expect(meta.members).toMatchObject([{ playerId: "ana", presence: "offline" }]);
    expect(meta.game).toBeUndefined();
  });

  it("hands a finished game's scores, with each player's name, beyond the room", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const quiz = { ...opening, mode: "quiz" as const };
    const command = (playerId: string, tag: string) =>
      receive(playerId, JSON.stringify({ _tag: "Room", command: { _tag: tag } }));
    await runIn(
      host.layer,
      Effect.gen(function* () {
        for (const playerId of ["ana", "ben"]) {
          yield* connect(quiz, { playerId, name: playerId.toUpperCase(), ...admission });
          yield* command(playerId, "Ready");
        }
        yield* command("ana", "Start");
        yield* TestClock.adjust(START_COUNTDOWN_MS);
        yield* fireDueTimers();
        yield* command("ana", "End");
      }),
    );
    expect(host.results).toHaveLength(1);
    expect(host.results[0]?.map(({ playerId, name }) => ({ playerId, name }))).toEqual(
      expect.arrayContaining([
        { playerId: "ana", name: "ANA" },
        { playerId: "ben", name: "BEN" },
      ]),
    );
  });

  it("tells clients of protocol 2, and only them, that the room changed outside its socket", async () => {
    const host = makeRoomHost(["ana", "ben"], [], ["ben"]);
    await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        yield* announceChange;
        yield* announceChange;
      }),
    );
    const revisions = (host.outbox.get("ben") ?? [])
      .filter((message) => (message as { _tag: string })._tag === "Room")
      .map((message) => (message as { room: { revision?: number } }).room.revision);
    expect(revisions.slice(-2)).toEqual([1, 2]);
    expect(rooms(host.outbox.get("ana") ?? [])).toEqual([]);
  });
});

describe("topics players suggest", () => {
  const tell = (playerId: string, action: unknown) =>
    receiveRoomAction(playerId, JSON.stringify({ _tag: "RoomAction", action }));

  it("opens them for the host, takes a guest's topic and tells the room", async () => {
    const host = makeRoomHost(["ana", "ben"], [], ["ana", "ben"]);
    const handled = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        yield* arrive("ben");
        const refused = yield* tell("ben", { _tag: "OpenTopics", open: true });
        yield* tell("ana", { _tag: "OpenTopics", open: true });
        yield* tell("ben", { _tag: "SuggestTopic", text: "Space" });
        const game = yield* receiveRoomAction("ben", JSON.stringify({ _tag: "Room" }));
        return { refused, game };
      }),
    );
    expect(handled).toEqual({ refused: true, game: false });
    const last = rooms(host.outbox.get("ana") ?? []).at(-1) as unknown as {
      room: { topicsOpen: boolean; topics: ReadonlyArray<{ text: string; by: string }> };
    };
    expect(last.room.topicsOpen).toBe(true);
    expect(last.room.topics).toMatchObject([{ text: "Space", by: "ben" }]);
  });
});
