import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import type { PublicQuizQuestion } from "@partyround/schema";
import QuizPlayingPhase from "./quiz-playing-phase.svelte";

const singleSelectQuestion: PublicQuizQuestion = {
  id: "q1",
  question: "What is 2 + 2?",
  controlType: "single-select",
  options: [
    { id: "a", label: "3" },
    { id: "b", label: "4" },
  ],
  difficulty: "easy",
  points: 10,
};

function renderPhase(onSubmitAnswer = vi.fn()) {
  render(QuizPlayingPhase, {
    props: {
      currentQuestion: singleSelectQuestion,
      questionNumber: 1,
      totalQuestions: 3,
      answeredCount: 0,
      totalPlayers: 2,
      onSubmitAnswer,
    },
  });

  return onSubmitAnswer;
}

describe("QuizPlayingPhase", () => {
  test("explains why submit is disabled before an answer is selected", () => {
    renderPhase();

    const submit = screen.getByRole("button", { name: "Submit answer" });

    expect(submit).toHaveProperty("disabled", true);
    expect(screen.getAllByText("Waiting for your answer").length).toBeGreaterThan(0);
  });

  test("enables submit after selection and shows submitted state after click", async () => {
    const onSubmitAnswer = renderPhase();

    await fireEvent.click(screen.getByRole("radio", { name: /4/ }));
    const submit = screen.getByRole("button", { name: "Submit answer" });

    expect(submit).toHaveProperty("disabled", false);
    expect(screen.getByText("Ready to lock in your answer.")).toBeTruthy();

    await fireEvent.click(submit);

    expect(onSubmitAnswer).toHaveBeenCalledWith({
      questionId: "q1",
      selectedOptionIds: ["b"],
    });
    expect(screen.queryByRole("button", { name: "Submit answer" })).toBeNull();
    expect(screen.getAllByText("Answer submitted").length).toBeGreaterThan(0);
    expect(screen.getByRole("radio", { name: /4/ })).toHaveProperty("disabled", true);
  });

  test("accepts submitted public answers without selected options", () => {
    render(QuizPlayingPhase, {
      props: {
        currentQuestion: singleSelectQuestion,
        questionNumber: 1,
        totalQuestions: 3,
        answeredCount: 1,
        totalPlayers: 2,
        submittedAnswer: {
          questionId: "q1",
          userId: "u2",
          answeredAt: Date.now(),
        },
        onSubmitAnswer: vi.fn(),
      },
    });

    expect(screen.queryByRole("button", { name: "Submit answer" })).toBeNull();
    expect(screen.getAllByText("Answer submitted").length).toBeGreaterThan(0);
  });
});
