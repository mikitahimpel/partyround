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
    const view = roomsViewOf(refetching);
    expect(view._tag === "List" && view.rooms).toEqual([room("open", 8)]);
    expect(roomsViewOf(AsyncResult.success([], { waiting: true }))._tag).toBe("Empty");
  });

  test("an empty list is empty, rooms are a list", () => {
    expect(roomsViewOf(AsyncResult.success([]))._tag).toBe("Empty");
    expect(roomsViewOf(AsyncResult.success([room("open", 8)]))._tag).toBe("List");
  });
});

describe("rooms in groups", () => {
  test("ended rooms go after the ones still to play, each group keeping its order", () => {
    const rooms = [room("completed", 8), room("open", 8), room("archived", 6), room("active", 4)];
    const view = roomsViewOf(AsyncResult.success(rooms));
    expect(view._tag === "List" && view.current.map((r) => r.status)).toEqual(["open", "active"]);
    expect(view._tag === "List" && view.ended.map((r) => r.status)).toEqual([
      "completed",
      "archived",
    ]);
  });
});

describe("roomStatsOf", () => {
  test("counts open rooms and seats", () => {
    const stats = roomStatsOf([room("open", 8), room("active", 12), room("archived", 6)]);
    expect(stats).toEqual({ hosted: 3, open: 2, seats: 26 });
  });
});
