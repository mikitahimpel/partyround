import { describe, test, expect, expectTypeOf } from "vitest";
import { fetchRoomState } from "./room-state-fetcher";
import type { ApiClient } from "$lib/core";
import type { PublicQuizAnswer, PublicQuizQuestion } from "@partyround/schema";

const mockApiClient = (data: any): ApiClient => ({
  fetch: async () => Response.json(data),
  get: async <T = unknown>() => data as T,
  post: async <T = unknown>() => ({}) as T,
});

const nonOkApiClient: ApiClient = {
  fetch: async () => new Response("unavailable", { status: 503 }),
  get: async () => {
    throw new Error("not used");
  },
  post: async () => {
    throw new Error("not used");
  },
};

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
    const publicQuestion: PublicQuizQuestion = {
      id: "q1",
      question: "Test?",
      controlType: "single-select",
      options: [{ id: "o1", label: "One" }],
      difficulty: "easy",
    };
    const publicAnswer: PublicQuizAnswer = {
      questionId: "q1",
      userId: "u1",
      answeredAt: 123,
    };

    const state = await fetchRoomState(
      mockApiClient({
        game: { status: "playing", activeRound: 1, activeRolePosition: 0 },
        players: [{ userId: "u1", isAdmin: true, status: "ready" }],
        roles: [{ createdBy: "u1", createdTo: "u2", round: 1, name: "Batman" }],
        questions: [publicQuestion],
        answers: [publicAnswer],
        teams: [{ id: "t1", name: "Team A", playerIds: ["u1"] }],
      }),
      "ABC123",
    );

    expectTypeOf(state.questions).toEqualTypeOf<ReadonlyArray<PublicQuizQuestion>>();
    expectTypeOf(state.answers).toEqualTypeOf<ReadonlyArray<PublicQuizAnswer>>();
    expect(state.game).toEqual({ status: "playing", activeRound: 1, activeRolePosition: 0 });
    expect(state.players).toHaveLength(1);
    expect(state.roles).toHaveLength(1);
    expect(state.questions).toHaveLength(1);
    expect(state.answers).toHaveLength(1);
    expect(state.teams).toHaveLength(1);
    expect(state.questions[0]).not.toHaveProperty("correctAnswers");
    expect(state.answers[0]).not.toHaveProperty("selectedOptionIds");
    expect(state.answers[0]).not.toHaveProperty("isCorrect");
    expect(state.answers[0]).not.toHaveProperty("points");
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

  test("rejects on network error", async () => {
    await expect(fetchRoomState(failingApiClient, "ABC123")).rejects.toThrow("network error");
  });

  test("rejects on non-ok response", async () => {
    await expect(fetchRoomState(nonOkApiClient, "ABC123")).rejects.toThrow(
      "Failed to fetch room state: 503",
    );
  });
});
