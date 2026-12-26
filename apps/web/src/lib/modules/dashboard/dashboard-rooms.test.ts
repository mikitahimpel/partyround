import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import type { Room } from "@partyround/schema";
import DashboardRooms from "./dashboard-rooms.svelte";

const room = (id: string, status: Room["status"]): Room => ({
  id,
  code: `CODE${id}`,
  name: `Room ${id}`,
  mode: "quiz",
  status,
  maxPlayers: 8,
  createdBy: "u1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
});

describe("DashboardRooms", () => {
  test("an error offers a retry", async () => {
    const onRetry = vi.fn();
    render(DashboardRooms, { props: { view: { _tag: "Error" }, onRetry } });

    await fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  test("the empty state points to room creation", () => {
    render(DashboardRooms, { props: { view: { _tag: "Empty" }, onRetry: () => {} } });

    expect(screen.getByText("No rooms yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create your first room" })).toBeTruthy();
  });

  test("open rooms link to the room, closed rooms do not", () => {
    const rooms = [room("1", "active"), room("2", "archived")];
    render(DashboardRooms, { props: { view: { _tag: "List", rooms }, onRetry: () => {} } });

    expect(screen.getByRole("link", { name: /Room 1/ }).getAttribute("href")).toBe(
      "/app/room/CODE1",
    );
    expect(screen.queryByRole("link", { name: /Room 2/ })).toBeNull();
    expect(screen.getByText("Archived")).toBeTruthy();
  });
});
