import { describe, expect, it, vi } from "vitest";
import { DisplayKey } from "../display/display-credentials";
import { RoomKey } from "../room/room-key";
import { displaySocketUrl, roomSocketUrl } from "./session-config";

const config = { apiUrl: "https://party.test/api/" };

describe("socket URLs", () => {
  it("dials the display socket over wss with its credentials in the query", () => {
    const key = new DisplayKey({ roomCode: "AB CD", displayId: "d-1", token: "a+b/c=" });
    expect(displaySocketUrl(config, key)).toBe(
      "wss://party.test/api/ws/room/AB%20CD/display?displayId=d-1&token=a%2Bb%2Fc%3D",
    );
  });

  it("dials a room by its code alone, with no display id or token, for the read-only view", () => {
    const key = new DisplayKey({ roomCode: "ABCD", displayId: "", token: "" });
    expect(displaySocketUrl(config, key)).toBe("wss://party.test/api/ws/room/ABCD/display?");
  });

  it("dials a local API over ws and leaves out a missing token", () => {
    const key = new RoomKey({ roomCode: "ABC", playerId: "ana", mode: "quiz", token: null });
    expect(roomSocketUrl({ apiUrl: "http://localhost:5173/api" }, key)).toBe(
      "ws://localhost:5173/api/ws/room/ABC?userId=ana&mode=quiz&v=2",
    );
  });

  it("never touches the URL class, which React Native only half implements", () => {
    vi.stubGlobal("URL", undefined);
    try {
      const key = new DisplayKey({ roomCode: "ABC", displayId: "d-1", token: "t" });
      expect(displaySocketUrl(config, key)).toBe(
        "wss://party.test/api/ws/room/ABC/display?displayId=d-1&token=t",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
