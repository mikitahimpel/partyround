import { describe, expect, it } from "@effect/vitest";
import { demoPictureIds, demoSeats } from "@partyround/display-model";

import { quizDemo } from "./demo.ts";
import {
  answerTokens,
  hasPictureOptions,
  lockedInLabel,
  questionTextRole,
  quizEyebrow,
  rightLabel,
  upcomingStagePictures,
} from "./stage-model.ts";

const [planning, firstAnswer, fourAnswers, secondQuestion, over] = quizDemo.map((beat) => beat(0));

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

  it("readies the open question's pictures and the next one's", () => {
    const ids = (view: typeof planning) => upcomingStagePictures(view!).map((p) => p.imageId);
    expect(ids(firstAnswer)).toEqual([
      demoPictureIds.athens,
      demoPictureIds.jupiter,
      demoPictureIds.saturn,
      demoPictureIds.neptune,
      demoPictureIds.mars,
    ]);
    expect(ids(secondQuestion)).toHaveLength(4);
    expect(ids(planning)).toEqual([]);
    expect(ids(over)).toEqual([]);
  });

  it("stands answers as picture cards once one has a picture", () => {
    if (firstAnswer?._tag !== "Answering" || secondQuestion?._tag !== "Answering") {
      throw new Error("demo order changed");
    }
    expect(hasPictureOptions(firstAnswer.questions[0]!)).toBe(false);
    expect(hasPictureOptions(secondQuestion.questions[1]!)).toBe(true);
  });

  it("sets a question with a picture a size smaller", () => {
    if (firstAnswer?._tag !== "Answering") {
      throw new Error("demo order changed");
    }
    const [withPicture, withoutPicture] = firstAnswer.questions;
    expect(questionTextRole(withPicture)).toBe("title");
    expect(questionTextRole(withoutPicture)).toBe("headline");
  });
});
