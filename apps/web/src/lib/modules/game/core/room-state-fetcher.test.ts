import { describe, test, expect } from "vitest";
import { fetchRoomState } from "./room-state-fetcher";
import type { ApiClient } from "$lib/core";

const mockApiClient = (data: any): ApiClient => ({
  fetch: async () => Response.json(data),
  get: async <T = unknown>() => data as T,
  post: async <T = unknown>() => ({}) as T,
});

const failingApiClient: ApiClient = {
  fetch: async () => {
    throw new Error("network error");
  },
  get: async () => {
    throw new Error("network error");
  },
  post: async () => {
    throw new Error("network error");
  },
};

describe("fetchRoomState", () => {
  test("returns full state when API returns all fields", async () => {
    const state = await fetchRoomState(
      mockApiClient({
        game: { status: "playing", activeRound: 1, activeRolePosition: 0 },
        players: [{ userId: "u1", isAdmin: true, status: "ready" }],
        roles: [{ createdBy: "u1", createdTo: "u2", round: 1, name: "Batman" }],
        questions: [{ id: "q1", question: "Test?" }],
        answers: [{ id: "a1", questionId: "q1", userId: "u1", selectedOptionIds: ["o1"] }],
        teams: [{ id: "t1", name: "Team A", playerIds: ["u1"] }],
      }),
      "ABC123",
    );

    expect(state.game).toEqual({ status: "playing", activeRound: 1, activeRolePosition: 0 });
    expect(state.players).toHaveLength(1);
    expect(state.roles).toHaveLength(1);
    expect(state.questions).toHaveLength(1);
    expect(state.answers).toHaveLength(1);
    expect(state.teams).toHaveLength(1);
  });

  test("defaults missing fields to null/empty arrays", async () => {
    const state = await fetchRoomState(mockApiClient({}), "ABC123");

    expect(state.game).toBeNull();
    expect(state.players).toEqual([]);
    expect(state.roles).toEqual([]);
    expect(state.questions).toEqual([]);
    expect(state.answers).toEqual([]);
    expect(state.teams).toEqual([]);
  });

  test("returns empty state on API error", async () => {
    const state = await fetchRoomState(failingApiClient, "ABC123");

    expect(state.game).toBeNull();
    expect(state.players).toEqual([]);
    expect(state.roles).toEqual([]);
    expect(state.questions).toEqual([]);
    expect(state.answers).toEqual([]);
    expect(state.teams).toEqual([]);
  });
});
