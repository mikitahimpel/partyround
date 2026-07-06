import { describe, expect, test } from "vitest";
import { render, screen, within } from "@testing-library/svelte";
import type { Player, PublicQuizAnswer, PublicQuizQuestion } from "@partyround/schema";
import QuizGameTestWrapper from "./quiz-game.test-wrapper.svelte";

const players: ReadonlyArray<Player> = [
  { userId: "alice", displayName: "Alice", isAdmin: true, status: "ready" },
  { userId: "bob", displayName: "Bob", isAdmin: false, status: "ready" },
];

const questions: ReadonlyArray<PublicQuizQuestion> = [
  {
    id: "q1",
    question: "Capital of France?",
    controlType: "single-select",
    options: [
      { id: "a", label: "Paris" },
      { id: "b", label: "Rome" },
    ],
    difficulty: "easy",
    points: 10,
  },
  {
    id: "q2",
    question: "Largest planet?",
    controlType: "single-select",
    options: [
      { id: "a", label: "Earth" },
      { id: "b", label: "Jupiter" },
    ],
    difficulty: "medium",
    points: 20,
  },
];

describe("QuizGame", () => {
  test("accepts hidden public answers during playing", async () => {
    const answers: ReadonlyArray<PublicQuizAnswer> = [
      {
        questionId: "q1",
        userId: "bob",
        answeredAt: 123,
      },
    ];

    render(QuizGameTestWrapper, {
      props: {
        status: "playing",
        currentUserId: "alice",
        players,
        answers,
        questions,
        currentQuestion: questions[0],
      },
    });

    expect(await screen.findByText("1/2 answered")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Submit Answer" })).toHaveProperty("disabled", true);
    expect(screen.queryByText("Answer Breakdown")).toBeNull();
  });

  test("uses revealed public answer points and correctness for scoreboard totals", async () => {
    const answers: ReadonlyArray<PublicQuizAnswer> = [
      {
        questionId: "q1",
        userId: "alice",
        selectedOptionIds: ["a"],
        answeredAt: 101,
        isCorrect: true,
        points: 10,
      },
      {
        questionId: "q2",
        userId: "alice",
        selectedOptionIds: ["a"],
        answeredAt: 102,
        isCorrect: false,
        points: 0,
      },
      {
        questionId: "q1",
        userId: "bob",
        selectedOptionIds: ["a"],
        answeredAt: 103,
        isCorrect: true,
        points: 10,
      },
      {
        questionId: "q2",
        userId: "bob",
        selectedOptionIds: ["b"],
        answeredAt: 104,
        isCorrect: true,
        points: 20,
      },
    ];

    render(QuizGameTestWrapper, {
      props: {
        status: "round-ended",
        currentUserId: "alice",
        players,
        answers,
        questions,
        currentQuestion: questions[1],
        questionIndex: 1,
      },
    });

    const rows = await screen.findAllByTestId("scoreboard-entry");
    expect(rows).toHaveLength(2);

    expect(within(rows[0]).getByText("Bob")).toBeTruthy();
    expect(within(rows[0]).getByText("2/2 correct")).toBeTruthy();
    expect(within(rows[0]).getByText("30")).toBeTruthy();

    expect(within(rows[1]).getByText("Alice")).toBeTruthy();
    expect(within(rows[1]).getByText("1/2 correct")).toBeTruthy();
    expect(within(rows[1]).getByText("10")).toBeTruthy();
  });
});
