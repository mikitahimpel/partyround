import { Effect, Option } from "effect";
import { describe, expect, it } from "vitest";
import { emptyRoomMeta } from "@partyround/game-sdk";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { forgetGames } from "./room-meta-sync";
import { startSession } from "./room-setup";
import { RoomStore } from "./room-store";
import { connect, disconnect } from "./ws-handler";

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
});
