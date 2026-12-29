import { Arbitrary } from "effect";
import { describe, expect, it } from "vitest";
import { assertProperty, displayWireFor, wireKeys } from "@partyround/game-sdk/testing";
import { Quiz } from "./definition";
import { QuizState } from "./schema";
import { answering, applyOk, HOST, revealed, roundOver } from "./fixtures.test-support";

const ALWAYS_SECRET_KEYS = ["correctAnswers"];
const SECRET_UNTIL_REVEAL_KEYS = ["selectedOptionIds", "textAnswer"];
// A board keeps its scores live, so a closed question's correctness shows between picks.
const SECRET_OFF_BOARD_KEYS = ["isCorrect"];

const isBoard = (state: QuizState) => state._tag !== "Planning" && state.board !== undefined;

const secretKeysFor = (state: QuizState) => {
  if (state._tag === "RoundOver" || state._tag === "Revealed") return ALWAYS_SECRET_KEYS;
  const correctness = isBoard(state) ? [] : SECRET_OFF_BOARD_KEYS;
  return [...ALWAYS_SECRET_KEYS, ...SECRET_UNTIL_REVEAL_KEYS, ...correctness];
};

const leaksNothing = (state: QuizState) => {
  const keys = wireKeys(displayWireFor(Quiz, state));
  return secretKeysFor(state).every((key) => !keys.includes(key));
};

const answered = () =>
  applyOk(answering(), HOST, {
    _tag: "SubmitAnswer",
    questionId: "q1",
    selectedOptionIds: ["a"],
    textAnswer: "Paris",
  });

describe("Quiz on a display", () => {
  it("never sends answer keys, nor choices before the reveal, in any state", async () => {
    await assertProperty(Arbitrary.schema(QuizState), leaksNothing);
  });

  it("shows that a player answered without showing what", () => {
    const keys = wireKeys(displayWireFor(Quiz, answered()));
    expect(keys).toContain("answeredAt");
    expect(keys).not.toContain("selectedOptionIds");
    expect(keys).not.toContain("textAnswer");
  });

  it("shows the closed question's answer and explanation, and nothing of the next", () => {
    const view = Quiz.projectDisplay(revealed());
    if (view._tag !== "Revealed") throw new Error("expected Revealed");
    expect(view.reveal).toEqual({
      questionId: "q1",
      accepted: ["a"],
      explanation: "A comes first.",
    });
    expect(view.answers.every((answer) => answer.isCorrect === true)).toBe(true);
    expect(JSON.stringify(view.questions)).not.toContain("Paris");
  });

  it("keeps a question's explanation off the wire until it is shown", () => {
    const explained = applyOk(answering(), HOST, { _tag: "CloseQuestion" });
    expect(wireKeys(displayWireFor(Quiz, answering()))).not.toContain("explanation");
    expect(Quiz.projectDisplay(explained)).toMatchObject({
      reveal: { questionId: "q1", explanation: "A comes first." },
    });
  });

  it("reveals correctness once the round is over", () => {
    const keys = wireKeys(displayWireFor(Quiz, roundOver()));
    expect(keys).toContain("isCorrect");
    expect(keys).not.toContain("correctAnswers");
  });
});
