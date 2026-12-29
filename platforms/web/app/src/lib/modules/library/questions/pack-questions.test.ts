import { describe, expect, test } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import type { PackQuestion } from "@partyround/game-quiz";
import PackQuestions from "./pack-questions.svelte";

const questions: ReadonlyArray<PackQuestion> = [
  {
    id: "capital",
    question: "Capital of France?",
    controlType: "single-select",
    options: [
      { id: "a", label: "Paris" },
      { id: "b", label: "Lyon" },
    ],
    correctAnswers: ["a"],
    difficulty: "easy",
    category: "Cities",
    explanation: "Paris has been the capital since 987.",
  },
  {
    id: "river",
    question: "Which river runs through Paris?",
    controlType: "text-input",
    options: [],
    correctAnswers: ["Seine"],
    difficulty: "easy",
    category: "Rivers",
    points: 20,
  },
];

describe("PackQuestions", () => {
  test("shows every question with its theme and points but no answer", () => {
    render(PackQuestions, { props: { questions } });
    expect(screen.getByRole("heading", { name: "Cities" })).toBeTruthy();
    expect(screen.getByText("Capital of France?")).toBeTruthy();
    expect(screen.getByText("20 pts")).toBeTruthy();
    expect(screen.queryByText(/Paris has been the capital/)).toBeNull();
    expect(screen.queryByText(/Seine/)).toBeNull();
  });

  test("opens one question's answer and leaves the others hidden", async () => {
    render(PackQuestions, { props: { questions } });
    const [first] = screen.getAllByRole("button", { name: "Show answer" });
    await fireEvent.click(first as HTMLElement);
    expect(screen.getByText(/Paris has been the capital/)).toBeTruthy();
    expect(screen.queryByText(/Seine/)).toBeNull();
    expect(screen.getAllByRole("button", { name: "Show answer" })).toHaveLength(1);
    await fireEvent.click(screen.getByRole("button", { name: "Hide answer" }));
    expect(screen.queryByText(/Paris has been the capital/)).toBeNull();
  });
});
