import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-core";
import { everyoneReady, isHostOf, playersOf } from "./room-players";

const seat = (playerId: string, overrides: Partial<Seat> = {}): Seat => ({
  playerId,
  name: playerId.toUpperCase(),
  role: "guest",
  presence: "online",
  readiness: "ready",
  ...overrides,
});

describe("room players", () => {
  it("lists online seats as players", () => {
    const seats = [seat("ana", { role: "host" }), seat("ben", { presence: "offline" })];
    expect(playersOf(seats)).toEqual([
      { userId: "ana", displayName: "ANA", isAdmin: true, status: "ready" },
    ]);
    expect(isHostOf(seats, "ana")).toBe(true);
  });

  it("needs two ready players online to start", () => {
    expect(everyoneReady([seat("ana")])).toBe(false);
    expect(everyoneReady([seat("ana"), seat("ben")])).toBe(true);
    expect(everyoneReady([seat("ana"), seat("ben", { readiness: "waiting" })])).toBe(false);
  });
});
