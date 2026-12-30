import { describe, expect, it } from "vitest";
import { boardSizeOf, droppedQuestions, emptyBoardSet, resizedSet } from "./board-set";

const SMALL = { rounds: 1, themes: 3, questions: 3, final: false };

const written = () => {
  const set = emptyBoardSet("en");
  const first = set.rounds[0]?.themes[0]?.questions[0];
  if (first !== undefined) Object.assign(first, { question: "Largest planet?", answer: "Jupiter" });
  const last = set.rounds[1]?.themes[4]?.questions[4];
  if (last !== undefined) Object.assign(last, { question: "Smallest planet?", answer: "Mercury" });
  return set;
};

describe("board set sizes", () => {
  it("starts at two rounds of five themes of five questions and a final", () => {
    expect(boardSizeOf(emptyBoardSet("ru"))).toEqual({
      rounds: 2,
      themes: 5,
      questions: 5,
      final: true,
    });
  });

  it("keeps what fits and counts the written questions a smaller board drops", () => {
    const set = written();
    expect(droppedQuestions(set, SMALL)).toBe(1);
    const small = resizedSet(set, SMALL);
    expect(boardSizeOf(small)).toEqual(SMALL);
    expect(small.rounds[0]?.themes[0]?.questions[0]?.answer).toBe("Jupiter");
    expect(small.final).toBeUndefined();
  });

  it("brings a switched-off final back as it was written", () => {
    const final = { theme: "Space", question: "Hottest planet?", answer: "Venus" };
    const without = resizedSet({ ...written(), final }, SMALL);
    const back = resizedSet(without, { ...SMALL, final: true }, final);
    expect(back.final).toEqual(final);
  });
});
