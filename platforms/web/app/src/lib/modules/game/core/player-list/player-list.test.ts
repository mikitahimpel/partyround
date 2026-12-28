import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import PlayerList from "./player-list.svelte";

describe("PlayerList", () => {
  test("renders display names for other players, You for self", () => {
    render(PlayerList, {
      props: {
        players: [
          { userId: "alice-id", displayName: "Alice", isAdmin: true, status: "ready" },
          { userId: "bob-id", displayName: "Bob", isAdmin: false, status: "not-ready" },
        ],
        currentUserId: "alice-id",
      },
    });

    expect(screen.getByText("You")).toBeTruthy();
    expect(screen.getAllByText("Bob").length).toBeGreaterThan(0);
  });

  test("renders guest stage names, not raw user ids, when viewed by another guest", () => {
    render(PlayerList, {
      props: {
        players: [
          {
            userId: "UDYgge6bbVpy4Izx323SZLdF28FdJH8A",
            displayName: "Alice",
            isAdmin: false,
            status: "ready",
          },
          {
            userId: "hbXYJ5yH0srSM98tfzuwj5DPYlGk54zq",
            displayName: "Charlie",
            isAdmin: false,
            status: "ready",
          },
        ],
        currentUserId: "5uCe5VXK9LSXxLyrFvgCeE1kqcu0PpYX",
      },
    });

    expect(screen.getAllByText("Alice").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Charlie").length).toBeGreaterThan(0);
    expect(screen.queryByText("UDYgge6bbVpy4Izx323SZLdF28FdJH8A")).toBeNull();
    expect(screen.queryByText("hbXYJ5yH0srSM98tfzuwj5DPYlGk54zq")).toBeNull();
  });

  test("shows admin badge", () => {
    render(PlayerList, {
      props: {
        players: [{ userId: "alice", displayName: "Alice", isAdmin: true, status: "ready" }],
        currentUserId: "alice",
      },
    });

    expect(screen.getByText("Host")).toBeTruthy();
  });

  test("shows player status", () => {
    render(PlayerList, {
      props: {
        players: [
          { userId: "alice", displayName: "Alice", isAdmin: false, status: "ready" },
          { userId: "bob", displayName: "Bob", isAdmin: false, status: "not-ready" },
        ],
        currentUserId: "alice",
      },
    });

    expect(screen.getByText("ready")).toBeTruthy();
    expect(screen.getByText("waiting")).toBeTruthy();
  });

  test("fills the room up to its capacity with open seats", () => {
    render(PlayerList, {
      props: {
        players: [{ userId: "alice", displayName: "Alice", isAdmin: true, status: "ready" }],
        currentUserId: "alice",
        seatCapacity: 3,
      },
    });

    expect(screen.getAllByText("Open seat")).toHaveLength(2);
  });
});
