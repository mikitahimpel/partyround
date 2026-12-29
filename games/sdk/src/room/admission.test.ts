import { describe, expect, it } from "vitest";
import type { Seat } from "../seat";
import { admit, type AdmissionRequest } from "./admission";
import type { RoomState } from "./room-state";

const seat = (playerId: string, presence: Seat["presence"] = "online"): Seat => ({
  playerId,
  name: playerId,
  role: playerId === "owner" ? "host" : "guest",
  presence,
  readiness: "waiting",
});

const lobby = (seats: ReadonlyArray<Seat>): RoomState<null> => ({ _tag: "Lobby", seats });

const request = (overrides: Partial<AdmissionRequest>): AdmissionRequest => ({
  playerId: "newcomer",
  ownerId: "owner",
  roomStatus: "open",
  maxPlayers: 3,
  ...overrides,
});

const codeOf = (state: RoomState<null>, overrides: Partial<AdmissionRequest>) => {
  const admission = admit(state, request(overrides));
  return admission._tag === "Denied" ? admission.code : "ADMITTED";
};

describe("admission", () => {
  it("admits a newcomer into an open lobby with room left", () => {
    expect(codeOf(lobby([seat("owner")]), {})).toBe("ADMITTED");
  });

  it("does not count the owner against guest capacity", () => {
    const seats = [seat("owner"), seat("a"), seat("b")];
    expect(codeOf(lobby(seats), {})).toBe("ROOM_FULL");
    expect(codeOf(lobby(seats), { playerId: "owner" })).toBe("ADMITTED");
  });

  it("ignores offline seats when counting capacity", () => {
    expect(codeOf(lobby([seat("owner"), seat("a"), seat("b", "offline")]), {})).toBe("ADMITTED");
  });

  it("refuses newcomers to closed rooms and running games", () => {
    expect(codeOf(lobby([]), { roomStatus: "active" })).toBe("ROOM_NOT_ACCEPTING_PLAYERS");
    const playing: RoomState<null> = { _tag: "Playing", seats: [seat("owner")], game: null };
    expect(codeOf(playing, {})).toBe("GAME_NOT_WAITING");
  });

  it("lets a returning player back into a running or finished game, not a closed room", () => {
    const seats = [seat("owner"), seat("a", "offline")];
    const playing: RoomState<null> = { _tag: "Playing", seats, game: null };
    expect(codeOf(playing, { playerId: "a", roomStatus: "active" })).toBe("ADMITTED");
    const finished: RoomState<null> = { _tag: "Finished", seats, game: null };
    expect(codeOf(finished, { playerId: "a", roomStatus: "active" })).toBe("ADMITTED");
    const closed = { playerId: "a", roomStatus: "completed" } as const;
    expect(codeOf(finished, closed)).toBe("ROOM_NOT_ACCEPTING_PLAYERS");
  });
});
