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

describe("moving on from a shown answer and from the results", () => {
  const HELD_UNTIL = 9_000;

  it("holds Next until the answer has been up for a while, and skips on a long press", () => {
    const view = { _tag: "Revealed" as const, index: 0, questions, heldUntil: HELD_UNTIL };
    const [next] = quizHostControls(view).actions;
    expect(next?.step).toEqual({ _tag: "Game", action: { _tag: "NextQuestion" } });
    expect(next?.hold).toEqual({
      until: HELD_UNTIL,
      skip: { _tag: "Game", action: { _tag: "NextQuestion", early: true } },
    });
  });

  it("holds Next round on the round's results", () => {
    const view = {
      _tag: "RoundOver" as const,
      round: 1,
      teams: [],
      questions,
      answers: [],
      heldUntil: HELD_UNTIL,
    };
    const [next] = quizHostControls(view).actions;
    const skip = { _tag: "Game", action: { _tag: "NextRound", early: true } };
    expect(next?.hold?.skip).toEqual(skip);
  });

  it("holds nothing in a game saved before answers were held", () => {
    const [next] = quizHostControls({ _tag: "Revealed", index: 0, questions }).actions;
    expect(next?.hold).toBeNull();
  });
});
