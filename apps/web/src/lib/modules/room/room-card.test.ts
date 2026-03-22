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
    expect(screen.getByText(/Quiz/)).toBeTruthy();
  });

  test("links to room page", () => {
    render(RoomCard, { props: { room: mockRoom } });
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/app/room/ABC123");
  });
});
