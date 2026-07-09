import { render, screen } from "@testing-library/svelte";
import { describe, expect, test, vi } from "vitest";
import LobbyPhase from "./lobby-phase.svelte";

const players = [
  { userId: "host-1", displayName: "Host", isAdmin: true, status: "ready" as const },
  { userId: "guest-1", displayName: "Guest", isAdmin: false, status: "ready" as const },
];

describe("LobbyPhase", () => {
  test("labels the ready toggle with the reversible action", () => {
    render(LobbyPhase, {
      props: {
        players,
        currentUserId: "host-1",
        isAdmin: true,
        isReady: true,
        allReady: true,
        roomCode: "ROOM42",
        maxPlayers: 8,
        onReady: vi.fn(),
        onStart: vi.fn(),
      },
    });

    expect(screen.getByRole("button", { name: "Not ready" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
  });

  test("labels the toggle Ready before the player is ready", () => {
    render(LobbyPhase, {
      props: {
        players: players.map((player) => ({ ...player, status: "not-ready" as const })),
        currentUserId: "host-1",
        isAdmin: true,
        isReady: false,
        allReady: false,
        roomCode: "ROOM42",
        maxPlayers: 8,
        onReady: vi.fn(),
        onStart: vi.fn(),
      },
    });

    expect(screen.getByRole("button", { name: "Ready" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
  });
});
