import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { describe, expect, test } from "vitest";
import { ConnectionState } from "@partyround/client-session";
import type { RoomState, Seat } from "@partyround/game-core";
import type { Room } from "@partyround/schema";
import DisplayRoom from "./display-room.svelte";

const room: Room = {
  id: "r1",
  code: "N9XJVZ",
  name: "Friday night",
  mode: "who-am-i",
  status: "open",
  maxPlayers: 8,
  createdBy: "maya",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

const seat = (playerId: string, name: string, readiness: Seat["readiness"]): Seat => ({
  playerId,
  name,
  role: "guest",
  presence: "online",
  readiness,
});
const seats = [seat("maya", "Maya", "ready"), seat("leo", "Leo", "waiting")];

type Game = { readonly title: string };

// `render` cannot pass the component's type argument, so the stage sees the game as unknown.
const titleOf = (game: unknown) =>
  typeof game === "object" && game !== null && "title" in game ? String(game.title) : "";

const stage = createRawSnippet((game: () => unknown, _seats: () => ReadonlyArray<Seat>) => ({
  render: () => `<p>${titleOf(game())}</p>`,
}));

const renderRoom = (state: RoomState<Game> | null) =>
  render(DisplayRoom, {
    props: {
      room,
      modeLabel: "Who Am I",
      origin: "https://party.test",
      connection: ConnectionState.Open(),
      state,
      timerEndsAt: null,
      board: {
        kind: "scores",
        entries: [{ id: "leo", name: "Leo", score: 20, mark: "none" }],
      },
      stage,
    },
  });

describe("DisplayRoom", () => {
  test("shows the join code, who is here and how many are ready in the lobby", () => {
    renderRoom({ _tag: "Lobby", seats });
    expect(screen.getByText("N9XJVZ")).toBeTruthy();
    expect(screen.getByRole("img", { name: /join room N9XJVZ/ })).toBeTruthy();
    expect(screen.getByText("1 of 2 ready")).toBeTruthy();
    expect(screen.getByText("Live")).toBeTruthy();
  });

  test("renders the game's stage and the scoreboard while playing", () => {
    renderRoom({ _tag: "Playing", seats, game: { title: "Round one" } });
    expect(screen.getByText("Round one")).toBeTruthy();
    expect(screen.getByText("Scoreboard")).toBeTruthy();
    expect(screen.getByText("20")).toBeTruthy();
  });

  test("waits for the first snapshot before drawing the room", () => {
    renderRoom(null);
    expect(screen.getByText("Loading the room…")).toBeTruthy();
  });
});
