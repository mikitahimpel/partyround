import { describe, expect, it } from "@effect/vitest";
import { demoSeats } from "@partyround/display-model";

import { playerSeatsOf, seatSlotsOf } from "./lobby-seats.ts";

const tags = (count: number, limit: number) =>
  seatSlotsOf(demoSeats.slice(0, count), limit).map((slot) =>
    slot._tag === "More" ? `+${slot.count}` : slot._tag,
  );

const crowd = [
  ...demoSeats,
  ...demoSeats.map((seat) => ({ ...seat, playerId: `${seat.playerId}2` })),
];

describe("seatSlotsOf", () => {
  it("adds a couple of open seats, within the room's limit", () => {
    expect(tags(3, 8)).toEqual(["Taken", "Taken", "Taken", "Open", "Open"]);
    expect(tags(1, 8)).toEqual(["Taken", "Open", "Open"]);
    expect(tags(2, 3)).toEqual(["Taken", "Taken", "Open"]);
    expect(tags(5, 5)).toEqual(["Taken", "Taken", "Taken", "Taken", "Taken"]);
  });

  it("ends a crowd in a count of the rest", () => {
    const slots = seatSlotsOf(crowd, 12).map((slot) => slot._tag);
    expect(slots).toEqual(["Taken", "Taken", "Taken", "Taken", "More"]);
    const more = seatSlotsOf(crowd, 12).at(-1);
    expect(more?._tag === "More" && more.count).toBe(6);
  });
});

describe("playerSeatsOf", () => {
  const host = { ...demoSeats[0]!, role: "host" as const };
  const seats = [host, ...demoSeats.slice(1, 3)];

  it("leaves out a host who only presents, and keeps one who plays", () => {
    expect(playerSeatsOf(seats, true).map((seat) => seat.role)).toEqual(["guest", "guest"]);
    expect(playerSeatsOf(seats, false)).toHaveLength(3);
  });
});
