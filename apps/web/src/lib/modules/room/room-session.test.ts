import { Option } from "effect";
import { describe, expect, it } from "vitest";
import { CloseReason, ConnectionState, RoomKey } from "@partyround/client-session";
import type { Room } from "@partyround/schema";
import { roomKeyOf, signalOf } from "./room-session";

const room = { code: "ROOM42", mode: "quiz" } as Room;

describe("room session", () => {
  it("keys the room by its code, mode and the signed-in player", () => {
    const key = roomKeyOf(room, Option.some({ userId: "ana", token: "t" }));
    expect(key).toEqual(
      new RoomKey({ roomCode: "ROOM42", mode: "quiz", playerId: "ana", token: "t" }),
    );
  });

  it("maps connection states to the status band", () => {
    expect(signalOf(ConnectionState.Open())).toBe("live");
    expect(signalOf(ConnectionState.Reconnecting({ attempt: 2 }))).toBe("reconnecting");
    expect(signalOf(ConnectionState.Closed({ reason: CloseReason.Left() }))).toBe("offline");
  });
});
