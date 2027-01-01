import { Option } from "effect";
import { describe, expect, it } from "@effect/vitest";
import type { RoomLobbyView } from "@partyround/game-sdk";
import { eveningOf } from "./evening.ts";

const member = (playerId: string, presence: "online" | "offline" = "online") => ({
  playerId,
  name: playerId.toUpperCase(),
  role: "guest" as const,
  presence,
});

const room: RoomLobbyView = {
  members: [member("ana"), member("ben"), member("cleo", "offline"), member("dan")],
  teams: [],
  totals: [
    { playerId: "ben", points: 30 },
    { playerId: "ana", points: 20 },
  ],
  lastResult: {
    gameId: "quiz",
    scores: [
      { playerId: "ana", points: 5 },
      { playerId: "ben", points: 9 },
      { playerId: "cleo", points: 1 },
      { playerId: "dan", points: 0 },
    ],
  },
  gamesFinished: 2,
};

describe("the evening between games", () => {
  it("is nothing before the room finishes a game", () => {
    expect(eveningOf(Option.none())).toBeUndefined();
    const fresh = { ...room, gamesFinished: 0, lastResult: undefined, totals: [] };
    expect(eveningOf(Option.some(fresh))).toBeUndefined();
  });

  it("names the last game's podium and the evening's leaders", () => {
    const evening = eveningOf(Option.some(room));
    expect(evening?.online).toBe(3);
    expect(evening?.lastGameId).toBe("quiz");
    expect(evening?.lastPodium.map((score) => score.name)).toEqual(["BEN", "ANA", "CLEO"]);
    expect(evening?.leaders).toEqual([
      { playerId: "ben", name: "BEN", points: 30 },
      { playerId: "ana", name: "ANA", points: 20 },
    ]);
  });
});
