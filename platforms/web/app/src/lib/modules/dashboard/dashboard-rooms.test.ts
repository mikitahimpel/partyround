import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import type { Room } from "@partyround/schema";
import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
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

const skeletons = () => document.querySelectorAll('[data-slot="skeleton"]');

describe("DashboardRooms", () => {
  test("a load that answers within the reveal delay never shows the skeleton", async () => {
    vi.useFakeTimers();
    const { rerender } = render(DashboardRooms, {
      props: { view: { _tag: "Loading" }, onRetry: () => {} },
    });
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS - 1);
    await tick();
    expect(skeletons()).toHaveLength(0);

    await rerender({ view: { _tag: "List", rooms: [room("1", "active")] }, onRetry: () => {} });
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS);
    await tick();
    expect(skeletons()).toHaveLength(0);
    expect(screen.getByRole("link", { name: /Room 1/ })).toBeTruthy();
    vi.useRealTimers();
  });

  test("a slow load shows the skeleton after the reveal delay", async () => {
    vi.useFakeTimers();
    render(DashboardRooms, { props: { view: { _tag: "Loading" }, onRetry: () => {} } });
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS);
    await tick();
    expect(skeletons().length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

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
