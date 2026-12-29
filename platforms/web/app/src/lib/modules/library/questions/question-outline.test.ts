import { describe, expect, it } from "vitest";
import type { PackQuestion } from "@partyround/game-quiz";
import { outlineOf } from "./question-outline";

const choice = (id: string, overrides: Partial<PackQuestion> = {}): PackQuestion => ({
  id,
  question: `Question ${id}`,
  controlType: "single-select",
  options: [
    { id: "a", label: "Paris" },
    { id: "b", label: "Lyon" },
  ],
  correctAnswers: ["a"],
  difficulty: "easy",
  ...overrides,
});

describe("questions-only outline", () => {
  it("groups by round, then by theme, cheapest first, keeping the editor's numbers", () => {
    const outline = outlineOf([
      choice("q1", { round: 2, category: "Rivers", points: 30 }),
      choice("q2", { category: "Cities", points: 20 }),
      choice("q3", { category: "Cities", points: 10 }),
      choice("q4", { round: 2, category: "Rivers", points: 10 }),
    ]);
    expect(outline.map((round) => round.round)).toEqual([1, 2]);
    expect(outline[0]?.themes).toMatchObject([
      {
        theme: "Cities",
        questions: [
          { id: "q3", number: 3 },
          { id: "q2", number: 2 },
        ],
      },
    ]);
    expect(outline[1]?.themes[0]?.questions.map((question) => question.points)).toEqual([10, 30]);
  });

  it("names the correct options and the accepted typed answers apart from the question", () => {
    const [round] = outlineOf([
      choice("pick", { explanation: "The capital." }),
      choice("typed", { controlType: "text-input", options: [], correctAnswers: ["Seine"] }),
    ]);
    const [pick, typed] = round?.themes[0]?.questions ?? [];
    expect(pick?.answer).toEqual({
      correct: ["Paris"],
      correctOptionIds: ["a"],
      explanation: "The capital.",
    });
    expect(pick?.points).toBe(10);
    expect(typed?.answer).toEqual({
      correct: ["Seine"],
      correctOptionIds: [],
      explanation: undefined,
    });
  });
});
