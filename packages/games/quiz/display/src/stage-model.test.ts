import { describe, expect, it } from "@effect/vitest";
import { demoSeats } from "@partyround/display-model";

import { quizDemo } from "./demo.ts";
import { answerTokens, lockedInLabel, quizEyebrow, rightLabel } from "./stage-model.ts";

const [planning, firstAnswer, fourAnswers, , over] = quizDemo.map((beat) => beat(0));

describe("quiz stage model", () => {
  it("lights a token for each player who answered", () => {
    const tokens = answerTokens(fourAnswers!, demoSeats);
    expect(tokens.map((token) => token.lit)).toEqual([true, true, true, true, false]);
    expect(lockedInLabel(tokens)).toBe("4 of 5 locked in");
    expect(lockedInLabel(answerTokens(firstAnswer!, demoSeats))).toBe("1 of 5 locked in");
  });

  it("labels each moment for the header", () => {
    expect(quizEyebrow(planning!)).toBe("Round 1");
    expect(quizEyebrow(firstAnswer!)).toBe("Question 1 of 2");
    expect(quizEyebrow(over!)).toBe("Round 1 complete");
  });

  it("counts right answers per question once the round is over", () => {
    expect(rightLabel(over!, "q-olympics", demoSeats.length)).toBe("3 of 5 right");
  });
});
