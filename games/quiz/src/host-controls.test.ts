import { describe, expect, it } from "vitest";
import type { PublicQuizQuestion } from "@partyround/schema";
import { quizHostControls } from "./host-controls";

const question = (id: string, category: string, points: number): PublicQuizQuestion => ({
  id,
  question: `${category} for ${points}`,
  controlType: "single-select",
  options: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  difficulty: "easy",
  category,
  points,
});

// Two themes of two prices, listed out of order: the topic grid sorts them as the Grid shows them.
const questions = [
  question("s2", "Space", 200),
  question("f1", "Food", 100),
  question("s1", "Space", 100),
  question("f2", "Food", 200),
];

const choosing = (played: ReadonlyArray<string>) => ({
  _tag: "Choosing" as const,
  round: 1,
  teams: [],
  questions,
  answers: [],
  board: { chooser: "ana", played },
});

describe("the topic grid's cells as host picks", () => {
  it("offers every open cell, keyed by the Grid's column and row", () => {
    const controls = quizHostControls(choosing(["s1"]));
    expect(controls.actions).toEqual([]);
    expect(controls.picks.map((pick) => [pick.key, pick.label.en])).toEqual([
      ["0:1", "Space · 200"],
      ["1:0", "Food · 100"],
      ["1:1", "Food · 200"],
    ]);
  });

  it("picks the cell's question for the side whose turn it is", () => {
    const [first] = quizHostControls(choosing([])).picks;
    expect(first?.step).toEqual({ _tag: "Game", action: { _tag: "PickCell", questionId: "s1" } });
  });
});
