import { describe, expect, it } from "vitest";
import type { Room } from "@partyround/schema";
import { gameSetupOf } from "./game-setup";

const room: Room = {
  id: "room-1",
  code: "VAVWVC",
  name: "New Year",
  mode: "quiz",
  status: "open",
  maxPlayers: 8,
  createdBy: "mikita",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

const pack = { packId: "pack-1", title: "Office trivia", count: 12, unit: "questions" };

describe("gameSetupOf", () => {
  it("has no pack until the host loads one", () => {
    expect(gameSetupOf(room)).toEqual({ _tag: "NoPack", gameId: "quiz" });
  });

  it("names the loaded pack and its size", () => {
    expect(gameSetupOf({ ...room, settings: { maxPlayers: 8, pack } })).toEqual({
      _tag: "Pack",
      gameId: "quiz",
      title: "Office trivia",
      count: 12,
      unit: "questions",
    });
  });

  it("names the night's game and where the night stands", () => {
    const night = {
      gameNightId: "night-1",
      title: "Friday",
      games: [
        { gameId: "who-am-i" as const, packId: "p1", packTitle: "Heroes" },
        { gameId: "quiz" as const, packId: "p2", packTitle: "Capitals" },
      ],
    };
    const playing = { ...room, plan: { _tag: "Playing" as const, night, index: 1 } };
    expect(gameSetupOf({ ...playing, settings: { maxPlayers: 8, pack } })).toEqual({
      _tag: "NightGame",
      gameId: "quiz",
      packTitle: "Capitals",
      nightTitle: "Friday",
      position: 2,
      total: 2,
    });
  });
});
