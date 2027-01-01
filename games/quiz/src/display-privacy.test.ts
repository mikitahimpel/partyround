import { Arbitrary } from "effect";
import { describe, expect, it } from "vitest";
import { assertProperty, displayWireFor, wireKeys } from "@partyround/game-sdk/testing";
import { Quiz } from "./definition";
import { QuizState } from "./schema";
import { answering, applyOk, HOST, onSecond, revealed, roundOver } from "./fixtures.test-support";

const ALWAYS_SECRET_KEYS = ["correctAnswers"];
// Closed questions keep their scores on show, but what a player chose is shown only in the reveal.
const SECRET_UNTIL_REVEAL_KEYS = ["selectedOptionIds", "textAnswer"];

const secretKeysFor = (state: QuizState) => {
  if (state._tag === "RoundOver" || state._tag === "Revealed") return ALWAYS_SECRET_KEYS;
  return [...ALWAYS_SECRET_KEYS, ...SECRET_UNTIL_REVEAL_KEYS];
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

  it("shows that a player answered the open question without showing what, or if it is right", () => {
    const keys = wireKeys(displayWireFor(Quiz, answered()));
    expect(keys).toContain("answeredAt");
    expect(keys).not.toContain("selectedOptionIds");
    expect(keys).not.toContain("textAnswer");
    expect(keys).not.toContain("isCorrect");
  });

  it("keeps a closed question's scores on the board while the next one is open", () => {
    const view = Quiz.projectDisplay(onSecond());
    if (view._tag !== "Answering") throw new Error("expected Answering");
    expect(view.answers.map((answer) => [answer.questionId, answer.points])).toEqual([
      ["q1", 20],
      ["q1", 20],
    ]);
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

  it("lets everyone look back at shown questions, but keeps each player's choice theirs", () => {
    const shown = onSecond();
    const [played] = Quiz.projectDisplay(shown).review ?? [];
    expect(played).toMatchObject({ round: 1, accepted: ["a"], explanation: "A comes first." });
    expect(
      played?.answers.map((answer) => [answer.userId, answer.isCorrect, answer.points]),
    ).toEqual([
      [HOST, true, 20],
      ["ben", true, 20],
    ]);
    expect(wireKeys(displayWireFor(Quiz, shown))).not.toContain("selectedOptionIds");
    const mine = Quiz.projectPlayer(shown, "ben").review?.[0]?.answers;
    expect(mine?.find((answer) => answer.userId === "ben")?.selectedOptionIds).toEqual(["a"]);
    expect(mine?.find((answer) => answer.userId === HOST)).not.toHaveProperty("selectedOptionIds");
  });

  it("reveals correctness once the round is over", () => {
    const keys = wireKeys(displayWireFor(Quiz, roundOver()));
    expect(keys).toContain("isCorrect");
    expect(keys).not.toContain("correctAnswers");
  });
});
