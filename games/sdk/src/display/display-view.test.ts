import { Schema } from "effect";
import { describe, expect, it } from "vitest";
import { Counter } from "../testing/counter-game";
import { displayRevoked, displaySnapshot, makeDisplayEventSchema } from "./display-event";
import { projectDisplayView } from "./display-view";

const seats = [
  { playerId: "ana", name: "Ana", role: "host", presence: "online", readiness: "ready" },
] as const;
const codec = Schema.fromJsonString(makeDisplayEventSchema(Counter.schemas.displayView));

describe("display view", () => {
  it("projects the game through the definition and keeps the next timer", () => {
    const room = { _tag: "Playing", seats, game: { _tag: "Counting", count: 3 } } as const;
    const view = projectDisplayView(Counter, room, 5_000);
    expect(view).toEqual({ room, timerEndsAt: 5_000 });
  });

  it("passes the lobby through with no timer", () => {
    const view = projectDisplayView(Counter, { _tag: "Lobby", seats }, undefined);
    expect(view).toEqual({ room: { _tag: "Lobby", seats }, timerEndsAt: null });
  });

  it("round-trips snapshots and revocations on the wire", () => {
    const snapshot = displaySnapshot(projectDisplayView(Counter, { _tag: "Lobby", seats }, 1));
    for (const event of [snapshot, displayRevoked]) {
      const decoded = Schema.decodeUnknownSync(codec)(Schema.encodeSync(codec)(event));
      expect(decoded).toEqual(event);
    }
  });
});
