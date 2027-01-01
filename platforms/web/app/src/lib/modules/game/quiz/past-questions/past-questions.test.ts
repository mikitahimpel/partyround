import { describe, expect, test } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { quizFixtures } from "$lib/modules/dev-preview";
import { pastBlocksOf, verdictOfEntry } from "./past-questions";
import PastQuestions from "./past-questions.svelte";

const { quizWithHistory } = quizFixtures;

describe("the past questions sheet's blocks", () => {
  const { history, roundResults } = quizWithHistory;

  test("lists the latest round first, its results above its questions, latest question first", () => {
    expect(pastBlocksOf(history, roundResults).map((block) => block.key)).toEqual([
      "2:q2",
      "results:1",
      "1:q3",
      "1:q1",
    ]);
  });

  test("says how the viewer did on each question", () => {
    expect(history.map((entry) => verdictOfEntry(entry)._tag)).toEqual(["Right", "Wrong", "Right"]);
  });
});

describe("PastQuestions", () => {
  test("shows the latest question on the pill and opens every question in the sheet", async () => {
    render(PastQuestions, {
      history: quizWithHistory.history,
      roundResults: quizWithHistory.roundResults,
    });
    const pill = screen.getByRole("button", { name: /Past questions/ });
    expect(pill.textContent).toContain("Question 1: right · +20");
    await fireEvent.click(pill);
    expect(screen.getByText("Round 1 results")).toBeTruthy();
    expect(screen.getByText("Pioneer 10")).toBeTruthy();
    expect(screen.getByText("Voyager 1 / Voyager 2")).toBeTruthy();
  });

  test("draws nothing before the first answer is shown", () => {
    render(PastQuestions, { history: [], roundResults: [] });
    expect(screen.queryByRole("button", { name: /Past questions/ })).toBeNull();
  });
});
