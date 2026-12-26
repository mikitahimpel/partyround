import { Arbitrary } from "effect";
import { describe, expect, it } from "vitest";
import { assertProperty, displayWireFor, wireKeys } from "@partyround/game-core/testing";
import { Quiz } from "./definition";
import { QuizState } from "./schema";
import { answering, applyOk, HOST, roundOver } from "./fixtures.test-support";

const ALWAYS_SECRET_KEYS = ["correctAnswers"];
const SECRET_UNTIL_REVEAL_KEYS = ["selectedOptionIds", "textAnswer", "isCorrect"];

const secretKeysFor = (state: QuizState) =>
  state._tag === "RoundOver"
    ? ALWAYS_SECRET_KEYS
    : [...ALWAYS_SECRET_KEYS, ...SECRET_UNTIL_REVEAL_KEYS];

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

  it("reveals correctness once the round is over", () => {
    const keys = wireKeys(displayWireFor(Quiz, roundOver()));
    expect(keys).toContain("isCorrect");
    expect(keys).not.toContain("correctAnswers");
  });
});
