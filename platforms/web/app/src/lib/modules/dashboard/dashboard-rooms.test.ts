import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import type { Room } from "@partyround/schema";
import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
import { AsyncResult } from "effect/reactivity";
import DashboardRooms from "./dashboard-rooms.svelte";
import { RoomsView, roomsViewOf } from "./rooms-view";

const listOf = (rooms: ReadonlyArray<Room>) => roomsViewOf(AsyncResult.success(rooms));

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
      props: { view: RoomsView.Loading(), onRetry: () => {} },
    });
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS - 1);
    await tick();
    expect(skeletons()).toHaveLength(0);

    await rerender({ view: listOf([room("1", "active")]), onRetry: () => {} });
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS);
    await tick();
    expect(skeletons()).toHaveLength(0);
    expect(screen.getByRole("link", { name: /Room 1/ })).toBeTruthy();
    vi.useRealTimers();
  });

  test("a slow load shows the skeleton after the reveal delay", async () => {
    vi.useFakeTimers();
    render(DashboardRooms, { props: { view: RoomsView.Loading(), onRetry: () => {} } });
    vi.advanceTimersByTime(LOADING_REVEAL_DELAY_MS);
    await tick();
    expect(skeletons().length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  test("an error offers a retry", async () => {
    const onRetry = vi.fn();
    render(DashboardRooms, { props: { view: RoomsView.Error(), onRetry } });

    await fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  test("the empty state walks a first-time host from a pack to a room", () => {
    render(DashboardRooms, { props: { view: RoomsView.Empty(), onRetry: () => {} } });

    expect(screen.getByRole("heading", { name: "Your first room of games" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Open the Library" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create room" })).toBeTruthy();
  });

  test("open rooms link to the room, ended rooms to their summary", () => {
    const rooms = [room("1", "active"), room("2", "archived")];
    render(DashboardRooms, { props: { view: listOf(rooms), onRetry: () => {} } });

    expect(screen.getByRole("link", { name: /Room 1/ }).getAttribute("href")).toBe(
      "/app/room/CODE1",
    );
    expect(screen.getByRole("link", { name: /Room 2/ }).getAttribute("href")).toBe(
      "/app/room/CODE2/summary",
    );
    // One chip beside the row and one under it; CSS shows one of them for the width.
    expect(screen.getAllByText("Ended").length).toBeGreaterThan(0);
  });

  test("every room says where it stands, an ended one with the day it ended", () => {
    const ended = { ...room("1", "completed"), updatedAt: "2027-01-01T12:00:00Z" };
    const rooms = [room("2", "open"), room("3", "created"), room("4", "active"), ended];
    render(DashboardRooms, { props: { view: listOf(rooms), onRetry: () => {} } });

    expect(screen.getAllByText("Lobby").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Not started").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Playing").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ended · Jan 1").length).toBeGreaterThan(0);
  });

  test("a room says how many games it played, never which game it is", () => {
    const rooms = [{ ...room("1", "open"), gamesPlayed: 3 }, room("2", "created")];
    render(DashboardRooms, { props: { view: listOf(rooms), onRetry: () => {} } });

    expect(screen.getByText("3 games played")).toBeTruthy();
    expect(screen.getByText("No games yet")).toBeTruthy();
    expect(screen.queryByText("Quiz")).toBeNull();
  });

  test("a room playing its first game says so, not that it has played none", () => {
    const session = { id: "s1", gameId: "quiz" as const, position: 0, startedAt: 0 };
    const rooms = [{ ...room("1", "active"), gamesPlayed: 0, currentSession: session }];
    render(DashboardRooms, { props: { view: listOf(rooms), onRetry: () => {} } });

    expect(screen.getByText("First game on")).toBeTruthy();
    expect(screen.queryByText("No games yet")).toBeNull();
  });

  test("ended rooms sit under their own heading, after the ones still to play", () => {
    const rooms = [room("1", "completed"), room("2", "open")];
    render(DashboardRooms, { props: { view: listOf(rooms), onRetry: () => {} } });
    const heading = screen.getByRole("heading", { name: "Ended · 1" });
    const order = heading.compareDocumentPosition(screen.getAllByRole("link")[0]);
    expect(order & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });
});
