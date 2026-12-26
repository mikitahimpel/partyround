import { describe, expect, it } from "vitest";
import { createListeners } from "$lib/core";
import type { RoomRows } from "../room-rows";
import { createPlayersCollection } from "./index";

const rowsWith = (playerIds: ReadonlyArray<string>): RoomRows => ({
  game: { status: "waiting", activeRound: null, activeRolePosition: null },
  players: playerIds.map((userId) => ({
    userId,
    displayName: userId,
    isAdmin: false,
    status: "not-ready",
  })),
  roles: [],
  questions: [],
  answers: [],
  teams: [],
});

describe("snapshot collections", () => {
  it("replaces their rows with every snapshot", async () => {
    const listeners = createListeners<RoomRows>();
    const players = createPlayersCollection({ subscribe: listeners.add });
    players.startSyncImmediate();
    listeners.emit(rowsWith(["ana", "ben"]));
    await players.toArrayWhenReady();
    expect([...players.keys()]).toEqual(["ana", "ben"]);
    listeners.emit(rowsWith(["ben", "cleo"]));
    expect([...players.keys()].sort()).toEqual(["ben", "cleo"]);
  });
});
