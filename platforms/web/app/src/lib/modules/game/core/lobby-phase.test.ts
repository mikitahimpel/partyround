import { render, screen } from "@testing-library/svelte";
import { describe, expect, test, vi } from "vitest";
import { GameSetup, lobbyView } from "@partyround/client-session";
import type { Lineup, Seat } from "@partyround/game-sdk";
import { createRawSnippet } from "svelte";
import LobbyPhase from "./lobby-phase.svelte";

const seat = (playerId: string, overrides: Partial<Seat> = {}): Seat => ({
  playerId,
  name: playerId,
  role: "guest",
  presence: "online",
  readiness: "waiting",
  ...overrides,
});

const noActions = createRawSnippet(() => ({ render: () => "<span></span>" }));

const PLAYS: Lineup = { minPlayers: 2, host: "plays" };
const PRESENTS: Lineup = { minPlayers: 2, host: "presents" };

const renderLobby = (seats: ReadonlyArray<Seat>, viewerId: string, lineup = PLAYS) => {
  const onReady = vi.fn();
  const onStart = vi.fn();
  render(LobbyPhase, {
    props: {
      view: lobbyView({ seats, viewerId, maxPlayers: 8, lineup, starting: false }),
      roomCode: "ROOM42",
      site: "partyround.day",
      setup: GameSetup.cases.Pack.make({
        gameId: "quiz",
        title: "Office trivia",
        count: 12,
        unit: "questions",
      }),
      busy: false,
      inviteActions: noActions,
      onReady,
      onStart,
    },
  });
  return { onReady, onStart };
};

const host = seat("Mikita", { role: "host", readiness: "ready" });

describe("LobbyPhase", () => {
  test("labels the ready toggle with the step it takes", () => {
    renderLobby([host, seat("Dasha")], "Mikita");
    const toggle = screen.getByRole("button", { name: "Not ready" });
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
  });

  test("says who the room waits for and keeps Start closed until then", () => {
    renderLobby([host, seat("Dasha")], "Mikita");
    expect(screen.getByText("Waiting for Dasha")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start game" }).hasAttribute("disabled")).toBe(true);
  });

  test("lets the host start once everyone is ready", () => {
    const { onStart } = renderLobby([host, seat("Dasha", { readiness: "ready" })], "Mikita");
    screen.getByRole("button", { name: "Start game" }).click();
    expect(onStart).toHaveBeenCalledOnce();
  });

  test("gives a guest no Start button, and asks them to get ready", () => {
    const { onReady } = renderLobby([host, seat("Dasha")], "Dasha");
    expect(screen.queryByRole("button", { name: "Start game" })).toBeNull();
    expect(screen.getByText("Are you ready?")).toBeTruthy();
    screen.getByRole("button", { name: "Ready" }).click();
    expect(onReady).toHaveBeenCalledOnce();
  });

  test("names the pack and its size in the setup row", () => {
    renderLobby([host], "Mikita");
    expect(screen.getByText("Office trivia")).toBeTruthy();
    expect(screen.getByText("12 questions")).toBeTruthy();
    expect(screen.getByText("1 of 8 · 1 ready")).toBeTruthy();
  });

  test("lets a host who only presents start without a Ready button or a seat in the count", () => {
    const waiting = seat("Mikita", { role: "host" });
    const players = [seat("Dasha", { readiness: "ready" }), seat("Oleg", { readiness: "ready" })];
    const { onStart } = renderLobby([waiting, ...players], "Mikita", PRESENTS);
    expect(screen.queryByRole("button", { name: "Ready" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Not ready" })).toBeNull();
    expect(screen.getByText("2 of 7 · 2 ready")).toBeTruthy();
    screen.getByRole("button", { name: "Start game" }).click();
    expect(onStart).toHaveBeenCalledOnce();
  });
});
