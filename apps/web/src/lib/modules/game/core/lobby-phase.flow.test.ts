import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import LobbyPhase from "./lobby-phase.svelte";
import type { Player } from "@partyround/schema";

const makePlayer = (overrides: Partial<Player>): Player =>
  ({
    userId: "u1",
    displayName: "Player 1",
    isAdmin: false,
    status: "not-ready",
    ...overrides,
  }) as Player;

const baseProps = {
  players: [] as Player[],
  currentUserId: "u1",
  isAdmin: false,
  isReady: false,
  allReady: false,
  roomCode: "DEMO42",
  onReady: () => {},
  onStart: () => {},
};

describe("LobbyPhase host vs attendee", () => {
  test("attendee does not see the Start button", () => {
    render(LobbyPhase, {
      props: {
        ...baseProps,
        players: [makePlayer({ userId: "u1" }), makePlayer({ userId: "u2", isAdmin: true })],
      },
    });

    expect(screen.queryByRole("button", { name: /Start Game/i })).toBeNull();
  });

  test("host sees both Ready and Start buttons", () => {
    render(LobbyPhase, {
      props: {
        ...baseProps,
        isAdmin: true,
        players: [
          makePlayer({ userId: "u1", isAdmin: true }),
          makePlayer({ userId: "u2", status: "ready" }),
        ],
      },
    });

    expect(screen.getByRole("button", { name: /Start Game/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Ready$/ })).toBeTruthy();
  });

  test("Start button is disabled until all players are ready", () => {
    render(LobbyPhase, {
      props: {
        ...baseProps,
        isAdmin: true,
        isReady: true,
        allReady: false,
        players: [
          makePlayer({ userId: "u1", isAdmin: true, status: "ready" }),
          makePlayer({ userId: "u2", status: "not-ready" }),
        ],
      },
    });

    const startBtn = screen.getByRole("button", { name: /Start Game.*waiting/i });
    expect(startBtn).toHaveProperty("disabled", true);
  });

  test("clicking Ready calls onReady", async () => {
    const onReady = vi.fn();
    render(LobbyPhase, {
      props: {
        ...baseProps,
        onReady,
        players: [makePlayer({ userId: "u1" })],
      },
    });

    await fireEvent.click(screen.getByRole("button", { name: /^Ready$/ }));
    expect(onReady).toHaveBeenCalled();
  });

  test("when all players are ready, host can press Start", async () => {
    const onStart = vi.fn();
    render(LobbyPhase, {
      props: {
        ...baseProps,
        isAdmin: true,
        isReady: true,
        allReady: true,
        onStart,
        players: [
          makePlayer({ userId: "u1", isAdmin: true, status: "ready" }),
          makePlayer({ userId: "u2", status: "ready" }),
        ],
      },
    });

    const startBtn = screen.getByRole("button", { name: /^Start Game$/i });
    expect(startBtn).toHaveProperty("disabled", false);
    await fireEvent.click(startBtn);
    expect(onStart).toHaveBeenCalled();
  });

  test("renders room code prominently", () => {
    render(LobbyPhase, {
      props: {
        ...baseProps,
        roomCode: "BANANA42",
        players: [makePlayer({ userId: "u1" })],
      },
    });

    expect(screen.getByText("BANANA42")).toBeTruthy();
  });
});
