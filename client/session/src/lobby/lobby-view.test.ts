import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-sdk";
import { lobbyView, type LobbyInput } from "./lobby-view";

const seat = (playerId: string, overrides: Partial<Seat> = {}): Seat => ({
  playerId,
  name: playerId[0]!.toUpperCase() + playerId.slice(1),
  role: "guest",
  presence: "online",
  readiness: "waiting",
  ...overrides,
});

const host = seat("mikita", { role: "host", readiness: "ready" });

const input = (seats: ReadonlyArray<Seat>, overrides: Partial<LobbyInput> = {}): LobbyInput => ({
  seats,
  viewerId: "mikita",
  maxPlayers: 8,
  minPlayers: 2,
  starting: false,
  ...overrides,
});

describe("lobbyView", () => {
  it("seats the players in order, then every open seat", () => {
    const view = lobbyView(
      input([host, seat("anya", { readiness: "ready" }), seat("oleg", { presence: "offline" })]),
    );
    expect(view.seats.map((place) => (place._tag === "Player" ? place.name : place._tag))).toEqual([
      "Mikita",
      "Anya",
      "Open",
      "Open",
      "Open",
      "Open",
      "Open",
      "Open",
    ]);
    expect(view.seats[0]).toMatchObject({ isYou: true, isHost: true, isReady: true });
    expect(view).toMatchObject({ joined: 2, ready: 2, capacity: 8, open: 6, isHost: true });
  });

  it("asks for more players before anything else", () => {
    const view = lobbyView(input([host], { minPlayers: 3 }));
    expect(view.status).toEqual({ _tag: "NeedPlayers", missing: 2 });
    expect(view.canStart).toBe(false);
  });

  it("asks the viewer to get ready first", () => {
    const view = lobbyView(input([host, seat("anya")], { viewerId: "anya" }));
    expect(view.status._tag).toBe("YouNotReady");
    expect(view).toMatchObject({ isHost: false, isReady: false });
  });

  it("names the one or two players the room waits for, and counts more", () => {
    expect(lobbyView(input([host, seat("dasha")])).status).toEqual({
      _tag: "WaitingForOne",
      name: "Dasha",
    });
    expect(lobbyView(input([host, seat("dasha"), seat("oleg")])).status).toEqual({
      _tag: "WaitingForTwo",
      first: "Dasha",
      second: "Oleg",
    });
    expect(lobbyView(input([host, seat("dasha"), seat("oleg"), seat("anya")])).status).toEqual({
      _tag: "WaitingForMany",
      count: 3,
    });
  });

  it("lets only the host start once everyone is ready", () => {
    const seats = [host, seat("anya", { readiness: "ready" })];
    expect(lobbyView(input(seats)).canStart).toBe(true);
    expect(lobbyView(input(seats, { viewerId: "anya" })).canStart).toBe(false);
    const starting = lobbyView(input(seats, { starting: true }));
    expect(starting.status._tag).toBe("Starting");
    expect(starting.canStart).toBe(false);
  });

  it("grows past a full room rather than showing negative open seats", () => {
    const view = lobbyView(input([host, seat("anya"), seat("oleg")], { maxPlayers: 2 }));
    expect(view).toMatchObject({ capacity: 3, open: 0 });
    expect(lobbyView(input([host, seat("anya")], { maxPlayers: null }))).toMatchObject({
      capacity: 2,
      open: 0,
    });
  });
});
