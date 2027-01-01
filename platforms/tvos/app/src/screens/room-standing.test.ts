import { describe, expect, it } from "@effect/vitest";
import type { OwnedRoom } from "@partyround/protocol-display";

import { inShowOrder, standingOf } from "./room-standing.ts";

const room = (code: string, status?: OwnedRoom["status"]): OwnedRoom => ({
  code,
  name: code,
  mode: "quiz",
  ...(status === undefined ? {} : { status }),
});

describe("room standing", () => {
  it("names each status the way the dashboard does", () => {
    expect(standingOf("active")).toBe("playing");
    expect(standingOf("open")).toBe("lobby");
    expect(standingOf("created")).toBe("notStarted");
    expect(standingOf("completed")).toBe("ended");
    expect(standingOf("archived")).toBe("ended");
    expect(standingOf(undefined)).toBe("notStarted");
  });

  it("puts a game on now first, then lobbies, keeping the server's order within each", () => {
    const rooms = [
      room("ENDED1", "completed"),
      room("NEW1", "created"),
      room("LOBBY1", "open"),
      room("PLAY1", "active"),
      room("LOBBY2", "open"),
    ];
    expect(inShowOrder(rooms).map((shown) => shown.code)).toEqual([
      "PLAY1",
      "LOBBY1",
      "LOBBY2",
      "NEW1",
      "ENDED1",
    ]);
  });
});
