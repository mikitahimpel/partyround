import { describe, expect, it } from "vitest";
import { fitGrid, gridQuestionsOf } from "./new-quiz";

const theme = (title: string, count: number) => ({
  title,
  questions: Array.from({ length: count }, (_, index) => ({
    question: `${title} ${index + 1}?`,
    answer: `${title} ${index + 1}`,
  })),
});

describe("fitGrid", () => {
  it("cuts more themes and prices than asked to the shape", () => {
    const drawn = Array.from({ length: 10 }, (_, index) => theme(`T${index + 1}`, 6));
    const grid = fitGrid(drawn, 6, 4);
    expect(grid.missing).toBe(0);
    expect(grid.themes.map((t) => t.title)).toEqual(["T1", "T2", "T3", "T4", "T5", "T6"]);
    expect(grid.themes.every((t) => t.questions.length === 4)).toBe(true);
  });

  it("leaves out a theme too short for its column and counts it missing", () => {
    const grid = fitGrid([theme("A", 4), theme("B", 3), theme("C", 5)], 3, 4);
    expect(grid.themes.map((t) => t.title)).toEqual(["A", "C"]);
    expect(grid.missing).toBe(1);
  });
});

describe("gridQuestionsOf", () => {
  it("prices each column's rows 100, 200, … with the theme as category", () => {
    const questions = gridQuestionsOf(fitGrid([theme("Space", 5)], 1, 4).themes, "medium");
    expect(questions.map((q) => q.points)).toEqual([100, 200, 300, 400]);
    expect(questions.every((q) => q.category === "Space")).toBe(true);
  });
});
