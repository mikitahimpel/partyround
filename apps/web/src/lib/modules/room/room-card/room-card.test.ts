import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import RoomCard from "./room-card.svelte";

describe("RoomCard", () => {
  const mockRoom = {
    id: "r1",
    code: "ABC123",
    name: "Test Room",
    mode: "quiz" as const,
    status: "open" as const,
    maxPlayers: 8,
    createdBy: "user-1",
    coverImageUrl: null,
    settings: { maxPlayers: 8 },
  };

  test("renders room name", () => {
    render(RoomCard, { props: { room: mockRoom } });
    expect(screen.getByText("Test Room")).toBeTruthy();
  });

  test("renders room code", () => {
    render(RoomCard, { props: { room: mockRoom } });
    expect(screen.getByText("Code: ABC123")).toBeTruthy();
  });

  test("shows quiz mode label", () => {
    render(RoomCard, { props: { room: mockRoom } });
    expect(screen.getAllByText(/Quiz/).length).toBeGreaterThan(0);
  });

  test("links to room page", () => {
    render(RoomCard, { props: { room: mockRoom } });
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/app/room/ABC123");
  });

  test("shows who-am-i mode label", () => {
    render(RoomCard, {
      props: { room: { ...mockRoom, mode: "who-am-i" as const } },
    });
    expect(screen.getAllByText(/Who Am I/).length).toBeGreaterThan(0);
  });

  test("displays max players count", () => {
    render(RoomCard, { props: { room: mockRoom } });
    expect(screen.getByText(/max 8 players/)).toBeTruthy();
  });

  test("displays room status", () => {
    render(RoomCard, { props: { room: mockRoom } });
    expect(screen.getAllByText(/open/).length).toBeGreaterThan(0);
  });

  test("renders correctly with completed status", () => {
    render(RoomCard, {
      props: { room: { ...mockRoom, status: "completed" as const } },
    });
    expect(screen.getAllByText(/completed/).length).toBeGreaterThan(0);
  });

  test("renders with different room code in link", () => {
    render(RoomCard, {
      props: { room: { ...mockRoom, code: "XYZ789" } },
    });
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/app/room/XYZ789");
    expect(screen.getByText("Code: XYZ789")).toBeTruthy();
  });
});
