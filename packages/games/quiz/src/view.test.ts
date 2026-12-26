import { describe, expect, it } from "vitest";
import { Quiz } from "./definition";
import { answering, applyOk, HOST, roundOver } from "./fixtures.test-support";

const answered = () =>
  applyOk(answering(), HOST, { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] });

describe("Quiz projections", () => {
  it("never sends correct answers", () => {
    for (const state of [answering(), roundOver()]) {
      const view = Quiz.projectPlayer(state, HOST);
      if (view._tag === "Planning") throw new Error("expected questions");
      expect(view.questions.every((question) => !("correctAnswers" in question))).toBe(true);
    }
  });

  it("shows players their own choice but not other players' choices", () => {
    const own = Quiz.projectPlayer(answered(), HOST);
    const other = Quiz.projectPlayer(answered(), "ben");
    if (own._tag !== "Answering" || other._tag !== "Answering")
      throw new Error("expected Answering");
    expect(own.answers[0]).toMatchObject({ selectedOptionIds: ["a"] });
    expect(other.answers[0]).not.toHaveProperty("selectedOptionIds");
    expect(other.answers[0]).not.toHaveProperty("isCorrect");
  });

  it("hides every choice on the display until the round ends", () => {
    const live = Quiz.projectDisplay(answered());
    if (live._tag !== "Answering") throw new Error("expected Answering");
    expect(live.answers[0]).not.toHaveProperty("selectedOptionIds");
    const done = Quiz.projectDisplay(roundOver());
    if (done._tag !== "RoundOver") throw new Error("expected RoundOver");
    expect(done.answers.every((answer) => answer.isCorrect !== undefined)).toBe(true);
  });
});
