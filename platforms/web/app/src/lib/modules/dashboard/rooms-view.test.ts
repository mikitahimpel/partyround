import { describe, expect, test } from "vitest";
import { AsyncResult } from "effect/reactivity";
import type { Room } from "@partyround/schema";
import { roomStatsOf, roomsViewOf } from "./rooms-view";

const room = (status: Room["status"], maxPlayers: number): Room => ({
  id: status,
  code: "FRI42K",
  name: "Friday night",
  mode: "who-am-i",
  status,
  maxPlayers,
  createdBy: "u1",
  coverImageUrl: null,
  settings: { maxPlayers },
});

describe("roomsViewOf", () => {
  test("initial is loading", () => {
    expect(roomsViewOf(AsyncResult.initial())._tag).toBe("Loading");
  });

  test("failure is an error until it retries", () => {
    expect(roomsViewOf(AsyncResult.fail("boom"))._tag).toBe("Error");
    expect(roomsViewOf(AsyncResult.fail("boom", { waiting: true }))._tag).toBe("Loading");
  });

  test("a refetch keeps the rooms already shown", () => {
    const refetching = AsyncResult.success([room("open", 8)], { waiting: true });
    expect(roomsViewOf(refetching)).toEqual({ _tag: "List", rooms: [room("open", 8)] });
    expect(roomsViewOf(AsyncResult.success([], { waiting: true }))._tag).toBe("Empty");
  });

  test("an empty list is empty, rooms are a list", () => {
    expect(roomsViewOf(AsyncResult.success([]))._tag).toBe("Empty");
    expect(roomsViewOf(AsyncResult.success([room("open", 8)]))._tag).toBe("List");
  });
});

describe("roomStatsOf", () => {
  test("counts open rooms and seats", () => {
    const stats = roomStatsOf([room("open", 8), room("active", 12), room("archived", 6)]);
    expect(stats).toEqual({ hosted: 3, open: 2, seats: 26 });
  });
});
