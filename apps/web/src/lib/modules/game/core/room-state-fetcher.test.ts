import { describe, test, expect, expectTypeOf } from "vitest";
import type { PublicQuizAnswer, PublicQuizQuestion } from "@partyround/schema";
import { createRecordingApiClient } from "$lib/core/api-client.test-support";
import { fetchRoomState } from "./room-state-fetcher";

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

const fullState = {
  game: { status: "playing", activeRound: 1, activeRolePosition: 0 },
  players: [{ userId: "u1", displayName: "Ann", isAdmin: true, status: "ready" }],
  roles: [
    { createdBy: "u1", createdTo: "u2", name: "Batman", position: 0, round: 1, isGuessed: false },
  ],
  questions: [publicQuestion],
  answers: [publicAnswer],
  teams: [{ id: "t1", name: "Team A", playerIds: ["u1"] }],
};

describe("fetchRoomState", () => {
  test("reads the room's state snapshot", async () => {
    const { apiClient, requests } = createRecordingApiClient(() => Response.json(fullState));

    const state = await fetchRoomState(apiClient, "ABC123");

    expect(requests[0]).toMatchObject({ method: "GET", path: "/api/rooms/ABC123/state" });
    expectTypeOf(state.questions).toEqualTypeOf<ReadonlyArray<PublicQuizQuestion>>();
    expectTypeOf(state.answers).toEqualTypeOf<ReadonlyArray<PublicQuizAnswer>>();
    expect(state).toEqual(fullState);
  });

  test("drops fields outside the public schema", async () => {
    const leaky = {
      ...fullState,
      questions: [{ ...publicQuestion, correctAnswers: ["o1"] }],
      answers: [{ ...publicAnswer, internalNote: "secret" }],
    };
    const { apiClient } = createRecordingApiClient(() => Response.json(leaky));

    const state = await fetchRoomState(apiClient, "ABC123");

    expect(state.questions[0]).not.toHaveProperty("correctAnswers");
    expect(state.answers[0]).not.toHaveProperty("internalNote");
  });

  test("rejects a malformed snapshot", async () => {
    const { apiClient } = createRecordingApiClient(() => Response.json({ players: "nope" }));

    await expect(fetchRoomState(apiClient, "ABC123")).rejects.toThrow("Request failed");
  });

  test("rejects with the server's refusal", async () => {
    const { apiClient } = createRecordingApiClient(() =>
      Response.json({ _tag: "Forbidden", message: "Not allowed for this room" }, { status: 403 }),
    );

    await expect(fetchRoomState(apiClient, "ABC123")).rejects.toThrow("Not allowed for this room");
  });
});
