import { describe, expect, it } from "vitest";
import { Option } from "effect";
import { AsyncResult } from "effect/reactivity";
import { RoomPlan, type Room, type RoomPack } from "@partyround/schema";
import { roomAtom } from "./api-atoms";
import { lobbySessionOf, switchReloads } from "./room-game-atoms";

const stored: RoomPack = { packId: "p1", title: "Capitals", count: 10, unit: "questions" };
const pushed: RoomPack = { packId: "p2", title: "Rivers", count: 8, unit: "questions" };

const room: Room = {
  id: "room-1",
  code: "ABC123",
  name: "Friday",
  mode: "quiz",
  status: "open",
  maxPlayers: 8,
  createdBy: "ana",
  coverImageUrl: null,
  settings: { maxPlayers: 8, pack: stored },
};

const night = {
  gameNightId: "n1",
  title: "Friday",
  games: [
    { gameId: "quiz", packId: "p1", packTitle: "Capitals" },
    { gameId: "board", packId: "p3", packTitle: "Pub board" },
  ],
} as const;

describe("lobbySessionOf", () => {
  it("names the room's game and the pack it keeps", () => {
    expect(lobbySessionOf(room, Option.none())).toEqual({
      gameId: "quiz",
      pack: Option.some(stored),
      night: Option.none(),
    });
  });

  it("prefers a pack pushed since the player connected, and says where the night is", () => {
    const planned = { ...room, plan: RoomPlan.cases.Playing.make({ night, index: 1 }) };
    const session = lobbySessionOf(planned, Option.some(pushed));
    expect(session.pack).toEqual(Option.some(pushed));
    expect(session.night).toEqual(Option.some({ title: "Friday", position: 2, total: 2 }));
  });
});

describe("switchReloads", () => {
  const loaded = AsyncResult.success(room);

  it("reloads the room once it moved to another game", () => {
    expect(switchReloads(loaded, "board")).toEqual([roomAtom(room.code)]);
  });

  it("reloads nothing while the game stays, no switch came, or the room is reloading", () => {
    expect(switchReloads(loaded, null)).toEqual([]);
    expect(switchReloads(loaded, "quiz")).toEqual([]);
    expect(switchReloads(AsyncResult.success(room, { waiting: true }), "board")).toEqual([]);
  });
});
