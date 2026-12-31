import { describe, expect, it } from "vitest";
import { Cause } from "effect";
import { AsyncResult } from "effect/reactivity";
import type { Room, RoomStatus } from "@partyround/schema";
import { joinAvailability } from "./join-availability";

const room = (status: RoomStatus): Room => ({
  id: "r1",
  code: "ABC123",
  name: "Lobby",
  mode: "who-am-i",
  status,
  maxPlayers: 8,
  createdBy: "host-1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
});

const failedWith = (tag: string) =>
  AsyncResult.failure<Room, unknown>(Cause.fail({ _tag: tag, message: tag }));

describe("joinAvailability", () => {
  it("waits while the code is being checked", () => {
    expect(joinAvailability(AsyncResult.initial())).toBe("checking");
  });

  it.each<RoomStatus>(["created", "open", "active"])("offers a seat in a %s room", (status) => {
    expect(joinAvailability(AsyncResult.success(room(status)))).toBe("open");
  });

  it.each<RoomStatus>(["completed", "archived"])("says a %s room has ended", (status) => {
    expect(joinAvailability(AsyncResult.success(room(status)))).toBe("ended");
  });

  it("says no room has the code when the server finds none", () => {
    expect(joinAvailability(failedWith("NotFound"))).toBe("missing");
  });

  it("keeps the seat form on any other failure", () => {
    expect(joinAvailability(failedWith("Internal"))).toBe("open");
  });
});
