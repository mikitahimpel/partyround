import { Schema } from "effect";
import { describe, expect, it } from "vitest";
import type { Seat } from "../seat";
import {
  emptyRoomMeta,
  enterGame,
  everyoneAway,
  followGame,
  lobbyView,
  RoomMessage,
  seatMembers,
} from "./room-meta";

const seat = (playerId: string, presence: Seat["presence"] = "online"): Seat => ({
  playerId,
  name: playerId.toUpperCase(),
  role: playerId === "ana" ? "host" : "guest",
  presence,
  readiness: "waiting",
});

const quiz = (phase: "Lobby" | "Playing" | "Finished") => ({ gameId: "quiz", phase }) as const;

describe("room meta", () => {
  it("keeps everyone who came as a member, offline once they have no seat", () => {
    const seated = seatMembers(emptyRoomMeta, [seat("ana"), seat("ben")]);
    const later = seatMembers(seated, [seat("ana"), seat("cleo", "offline")]);
    expect(later.members.map(({ playerId, presence }) => ({ playerId, presence }))).toEqual([
      { playerId: "ana", presence: "online" },
      { playerId: "ben", presence: "offline" },
      { playerId: "cleo", presence: "offline" },
    ]);
    expect(everyoneAway(later).members.every((member) => member.presence === "offline")).toBe(true);
  });

  it("adds each finished game's scores to the room's totals", () => {
    const scores = [
      { playerId: "ana", points: 3 },
      { playerId: "ben", points: 5 },
    ];
    let meta = enterGame(emptyRoomMeta, quiz("Lobby"), undefined);
    meta = followGame(meta, quiz("Playing"), () => scores);
    meta = followGame(meta, quiz("Finished"), () => scores);
    meta = enterGame(meta, { gameId: "board", phase: "Lobby" }, undefined);
    meta = followGame(meta, { gameId: "board", phase: "Finished" }, () => [
      { playerId: "ana", points: 4 },
    ]);
    const view = lobbyView(meta);
    expect(view.totals).toEqual([
      { playerId: "ana", points: 7 },
      { playerId: "ben", points: 5 },
    ]);
    expect(view.gamesFinished).toBe(2);
    expect(view.lastResult).toEqual({ gameId: "board", scores: [{ playerId: "ana", points: 4 }] });
  });

  it("counts a game finished twice once, with its last scores", () => {
    let meta = enterGame(emptyRoomMeta, quiz("Lobby"), 0);
    meta = followGame(meta, quiz("Finished"), () => [{ playerId: "ana", points: 1 }]);
    meta = followGame(meta, quiz("Playing"), () => undefined);
    meta = followGame(meta, quiz("Finished"), () => [{ playerId: "ana", points: 2 }]);
    // The night moves on and comes back to the same game, already finished.
    meta = enterGame(meta, { gameId: "board", phase: "Lobby" }, 1);
    meta = enterGame(meta, quiz("Lobby"), 0);
    meta = followGame(meta, quiz("Finished"), () => [{ playerId: "ana", points: 2 }]);
    expect(lobbyView(meta).totals).toEqual([{ playerId: "ana", points: 2 }]);
  });

  it("round-trips the room message on the wire", () => {
    const meta = seatMembers(enterGame(emptyRoomMeta, quiz("Lobby"), undefined), [seat("ana")]);
    const codec = Schema.fromJsonString(RoomMessage);
    const message = RoomMessage.make({ room: lobbyView(meta) });
    expect(Schema.decodeUnknownSync(codec)(Schema.encodeSync(codec)(message))).toEqual(message);
  });
});
