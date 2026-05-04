import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import PlayerList from "./player-list.svelte";

describe("PlayerList", () => {
  test("renders player names", () => {
    render(PlayerList, {
      props: {
        players: [
          { userId: "alice", isAdmin: true, status: "ready" },
          { userId: "bob", isAdmin: false, status: "not-ready" },
        ],
        currentUserId: "alice",
      },
    });

    expect(screen.getByText("alice")).toBeTruthy();
    expect(screen.getByText("bob")).toBeTruthy();
  });

  test("shows admin badge", () => {
    render(PlayerList, {
      props: {
        players: [{ userId: "alice", isAdmin: true, status: "ready" }],
        currentUserId: "alice",
      },
    });

    expect(screen.getByText("Admin")).toBeTruthy();
  });

  test("shows player status", () => {
    render(PlayerList, {
      props: {
        players: [
          { userId: "alice", isAdmin: false, status: "ready" },
          { userId: "bob", isAdmin: false, status: "not-ready" },
        ],
        currentUserId: "alice",
      },
    });

    expect(screen.getByText("ready")).toBeTruthy();
    expect(screen.getByText("not-ready")).toBeTruthy();
  });
});
