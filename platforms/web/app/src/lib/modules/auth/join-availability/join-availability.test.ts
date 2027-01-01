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

// No TV has the code unless a test says so.
const notTv = AsyncResult.success({ pairing: false });
const tv = AsyncResult.success({ pairing: true });

describe("joinAvailability", () => {
  it("says a code is the TV's, not a room's, when it is a TV's pairing code", () => {
    expect(joinAvailability(failedWith("NotFound"), tv)).toBe("tv-code");
  });

  it("waits for the TV check before saying no room has the code", () => {
    expect(joinAvailability(failedWith("NotFound"), AsyncResult.initial())).toBe("checking");
  });

  it("falls back to no room when the TV check fails", () => {
    const failedCheck = AsyncResult.failure<{ pairing: boolean }, unknown>(
      Cause.fail({ _tag: "Internal" }),
    );
    expect(joinAvailability(failedWith("NotFound"), failedCheck)).toBe("missing");
  });

  it("waits while the code is being checked", () => {
    expect(joinAvailability(AsyncResult.initial(), notTv)).toBe("checking");
  });

  it.each<RoomStatus>(["created", "open", "active"])("offers a seat in a %s room", (status) => {
    expect(joinAvailability(AsyncResult.success(room(status)), notTv)).toBe("open");
  });

  it.each<RoomStatus>(["completed", "archived"])("says a %s room has ended", (status) => {
    expect(joinAvailability(AsyncResult.success(room(status)), notTv)).toBe("ended");
  });

  it("says no room has the code when the server finds none", () => {
    expect(joinAvailability(failedWith("NotFound"), notTv)).toBe("missing");
  });

  it("keeps the seat form on any other failure", () => {
    expect(joinAvailability(failedWith("Internal"), notTv)).toBe("open");
  });
});
