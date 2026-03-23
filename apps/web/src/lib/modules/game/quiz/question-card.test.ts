import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import QuestionCard from "./question-card.svelte";

describe("QuestionCard", () => {
  const children = createRawSnippet(() => ({
    render: () => "<p>Answer choices here</p>",
  }));

  test("renders question text", () => {
    render(QuestionCard, {
      props: {
        questionText: "What is the capital of France?",
        questionNumber: 1,
        totalQuestions: 10,
        difficulty: "easy",
        children,
      },
    });

    expect(screen.getByText("What is the capital of France?")).toBeTruthy();
  });

  test("renders question number and total", () => {
    render(QuestionCard, {
      props: {
        questionText: "Some question",
        questionNumber: 3,
        totalQuestions: 5,
        difficulty: "medium",
        children,
      },
    });

    expect(screen.getByText("Question 3/5")).toBeTruthy();
  });

  test("renders difficulty", () => {
    render(QuestionCard, {
      props: {
        questionText: "Some question",
        questionNumber: 1,
        totalQuestions: 1,
        difficulty: "hard",
        children,
      },
    });

    expect(screen.getByText("hard")).toBeTruthy();
  });

  test("renders points when provided", () => {
    render(QuestionCard, {
      props: {
        questionText: "Some question",
        questionNumber: 1,
        totalQuestions: 1,
        difficulty: "easy",
        points: 15,
        children,
      },
    });

    expect(screen.getByText("15 pts")).toBeTruthy();
  });

  test("does not render points when not provided", () => {
    render(QuestionCard, {
      props: {
        questionText: "Some question",
        questionNumber: 1,
        totalQuestions: 1,
        difficulty: "easy",
        children,
      },
    });

    expect(screen.queryByText(/pts/)).toBeNull();
  });
});
