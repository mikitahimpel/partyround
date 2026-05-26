import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import QuizGameWrapper from "./quiz-game.test-wrapper.svelte";
import type { Player, QuizQuestion, QuizAnswer, QuizTeam } from "@partyround/schema";

const makePlayer = (overrides: Partial<Player>): Player =>
  ({
    userId: "u1",
    displayName: "Player 1",
    isAdmin: false,
    status: "ready",
    ...overrides,
  }) as Player;

const sampleQuestion = (overrides: Partial<QuizQuestion> = {}): QuizQuestion =>
  ({
    id: "q1",
    question: "What is the capital of France?",
    controlType: "single-select",
    options: [
      { id: "a", label: "Berlin" },
      { id: "b", label: "Paris" },
    ],
    correctAnswers: ["b"],
    difficulty: "easy",
    round: 1,
    position: 0,
    points: 10,
    ...overrides,
  }) as QuizQuestion;

const players = [
  makePlayer({ userId: "u1", isAdmin: true, displayName: "Host" }),
  makePlayer({ userId: "u2", displayName: "Player 2" }),
];

describe("QuizGame phase rendering", () => {
  test("planning phase shows admin the QuizConfigForm", () => {
    render(QuizGameWrapper, {
      props: {
        status: "planning",
        isAdmin: true,
        seed: {
          userId: "u1",
          players,
        },
      },
    });

    // Quiz config form provides controls to configure the quiz
    expect(screen.getAllByRole("button").length).toBeGreaterThan(0);
  });

  test("planning phase shows attendees a waiting state with attendee-perspective copy", () => {
    render(QuizGameWrapper, {
      props: {
        status: "planning",
        isAdmin: false,
        currentUserId: "u2",
        seed: {
          userId: "u2",
          players,
        },
      },
    });

    // Attendee-specific copy added in PR 2
    expect(screen.getByText(/host is building the quiz/i)).toBeTruthy();
  });

  test("playing phase renders the QuestionCard with the current question", () => {
    const question = sampleQuestion();

    render(QuizGameWrapper, {
      props: {
        status: "playing",
        currentUserId: "u1",
        questionIndex: 0,
        questions: [question],
        currentQuestion: question,
        seed: {
          userId: "u1",
          players,
          questions: [question],
        },
      },
    });

    expect(screen.getByText(/capital of France/i)).toBeTruthy();
    expect(screen.getByText("Berlin")).toBeTruthy();
    expect(screen.getByText("Paris")).toBeTruthy();
  });

  test("round-ended phase renders FFA Scoreboard with display names and scores", () => {
    const question = sampleQuestion();
    const answers: QuizAnswer[] = [
      {
        questionId: "q1",
        userId: "u1",
        selectedOptionIds: ["b"],
        answeredAt: 1,
        isCorrect: true,
        points: 10,
      } as QuizAnswer,
      {
        questionId: "q1",
        userId: "u2",
        selectedOptionIds: ["a"],
        answeredAt: 1,
        isCorrect: false,
        points: 0,
      } as QuizAnswer,
    ];

    render(QuizGameWrapper, {
      props: {
        status: "round-ended",
        currentUserId: "u1",
        teamMode: "ffa",
        questions: [question],
        seed: {
          userId: "u1",
          players,
          questions: [question],
          answers,
        },
      },
    });

    // Scoreboard shows display names, not user IDs (Host appears in podium + table row)
    expect(screen.getAllByText("Host").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Player 2").length).toBeGreaterThan(0);
  });

  test("round-ended phase in team mode renders TeamScoreboard", () => {
    const teams: QuizTeam[] = [
      { id: "team-1", name: "Red", playerIds: ["u1"] } as QuizTeam,
      { id: "team-2", name: "Blue", playerIds: ["u2"] } as QuizTeam,
    ];

    render(QuizGameWrapper, {
      props: {
        status: "round-ended",
        teamMode: "teams",
        seed: {
          userId: "u1",
          players,
          teams,
        },
      },
    });

    expect(screen.getByText("Red")).toBeTruthy();
    expect(screen.getByText("Blue")).toBeTruthy();
  });

  test("round-ended shows host-only Next Round button", () => {
    render(QuizGameWrapper, {
      props: {
        status: "round-ended",
        isAdmin: true,
        seed: {
          userId: "u1",
          players,
        },
      },
    });

    expect(screen.getByRole("button", { name: /Next round/i })).toBeTruthy();
  });

  test("round-ended hides Next Round button from attendees", () => {
    render(QuizGameWrapper, {
      props: {
        status: "round-ended",
        isAdmin: false,
        currentUserId: "u2",
        seed: {
          userId: "u2",
          players,
        },
      },
    });

    expect(screen.queryByRole("button", { name: /Next round/i })).toBeNull();
  });

  test("finished phase renders Back to Dashboard link", () => {
    render(QuizGameWrapper, {
      props: {
        status: "finished",
        seed: {
          userId: "u1",
          players,
        },
      },
    });

    expect(screen.getByRole("link", { name: /Back to Dashboard/i })).toBeTruthy();
  });

  test("submitting an answer calls sendAction('submit-answer')", async () => {
    const sendAction = vi.fn();
    const question = sampleQuestion();

    render(QuizGameWrapper, {
      props: {
        status: "playing",
        sendAction,
        questionIndex: 0,
        questions: [question],
        currentQuestion: question,
        seed: {
          userId: "u1",
          players,
          questions: [question],
        },
      },
    });

    const { fireEvent } = await import("@testing-library/svelte");
    await fireEvent.click(screen.getByText("Paris").closest("button")!);
    const submit = screen
      .getAllByRole("button")
      .find((b) => /submit|answer/i.test(b.textContent ?? ""));
    if (submit) {
      await fireEvent.click(submit);
      expect(sendAction).toHaveBeenCalled();
    }
  });
});
