import { describe, expect, it } from "vitest";
import { demoPictureIds, demoSeats, type StageScreen } from "@partyround/game-sdk/screen";
import { quizDemo } from "./demo";
import {
  answerTokens,
  hasPictureOptions,
  lockedInLabel,
  questionScale,
  quizEyebrow,
  quizPicturesAhead,
  quizScreen,
} from "./screen";

const [planning, firstAnswer, fourAnswers, shown, secondQuestion, over] = quizDemo.map((beat) =>
  beat(0),
);
const TIMER_ENDS_AT = 30_000;
const scene = { seats: demoSeats, timerEndsAt: TIMER_ENDS_AT, locale: "en" } as const;
const ruScene = { ...scene, locale: "ru" } as const;

const playOf = (screen: StageScreen) => {
  if (screen._tag !== "Play") throw new Error(`expected Play, got ${screen._tag}`);
  return screen;
};

describe("quiz big screen", () => {
  it("lights a token for each player who answered", () => {
    const tokens = answerTokens(fourAnswers!, demoSeats);
    expect(tokens.map((token) => token.lit)).toEqual([true, true, true, true, false]);
    expect(lockedInLabel(tokens, "en")).toBe("4 of 5 locked in");
    expect(lockedInLabel(answerTokens(firstAnswer!, demoSeats), "en")).toBe("1 of 5 locked in");
    expect(lockedInLabel(tokens, "ru")).toBe("Ответили 4 из 5");
  });

  it("labels each moment for the header", () => {
    expect(quizEyebrow(planning!, "en")).toBe("Round 1");
    expect(quizEyebrow(firstAnswer!, "en")).toBe("Question 1 of 2");
    expect(quizEyebrow(over!, "en")).toBe("Round 1 complete");
    expect(quizEyebrow(firstAnswer!, "ru")).toBe("Вопрос 1 из 2");
    expect(quizEyebrow(over!, "ru")).toBe("Раунд 1 завершён");
  });

  it("shows the closed question's answer, why, and who scored", () => {
    const { heading, body, footer } = playOf(quizScreen(shown!, scene));
    expect(heading.detail).toBe("Athens hosted the first modern Games in 1896.");
    expect(heading.aside.map((aside) => aside._tag)).toEqual(["Picture"]);
    expect(body[0]).toMatchObject({ _tag: "Choices" });
    const choices = body[0]?._tag === "Choices" ? body[0].items : [];
    expect(choices.map((choice) => choice.state)).toEqual(["faded", "chosen", "faded", "faded"]);
    expect(footer).toMatchObject({ _tag: "Awards", empty: "Nobody got this one" });
    const awards = footer?._tag === "Awards" ? footer.awards : [];
    expect(awards.every((award) => award.points === 10)).toBe(true);
    expect(quizEyebrow(shown!, "ru")).toBe("Вопрос 1 из 2");
  });

  it("waits on a moment while the host picks questions", () => {
    expect(quizScreen(planning!, scene)).toMatchObject({
      _tag: "Moment",
      prop: "question-card-stack",
    });
  });

  it("sets the question on the card stack with its picture and the timer", () => {
    const { heading, body, footer } = playOf(quizScreen(firstAnswer!, scene));
    expect(heading.prop).toEqual({
      name: "question-card-stack",
      size: "large",
      counter: { current: 1, total: 2 },
    });
    expect(heading.aside.map((aside) => aside._tag)).toEqual(["Picture", "Timer"]);
    expect(body[0]).toMatchObject({ _tag: "Choices", look: "cards" });
    expect(footer).toMatchObject({ _tag: "Tokens", note: "1 of 5 locked in" });
  });

  it("keys each answer and colours it by its position", () => {
    const { body } = playOf(quizScreen(secondQuestion!, scene));
    const choices = body[0];
    if (choices?._tag !== "Choices") throw new Error("expected choices");
    expect(choices.items.map((item) => [item.key, item.tone])).toEqual([
      ["A", 0],
      ["B", 1],
      ["C", 2],
      ["D", 3],
    ]);
  });

  it("shrinks the card stack when the answers are pictures", () => {
    const { heading } = playOf(quizScreen(secondQuestion!, scene));
    expect(heading.prop?.size).toBe("compact");
  });

  it("counts right answers per question once the round is over", () => {
    const screen = quizScreen(over!, scene);
    if (screen._tag !== "Results") throw new Error("expected results");
    expect(screen.rows[0]).toEqual({
      number: 1,
      text: "Which city hosted the first modern Olympic Games?",
      note: "3 of 5 right",
    });
  });

  it("speaks Russian when the screen does", () => {
    expect(quizScreen(planning!, ruScene)).toMatchObject({ title: "Ведущий выбирает вопросы" });
    const screen = quizScreen(over!, ruScene);
    if (screen._tag !== "Results") throw new Error("expected results");
    expect(screen.title).toBe("Раунд 1 завершён");
    expect(screen.rows[0]?.note).toBe("Верно 3 из 5");
  });

  it("readies the open question's pictures and the next one's", () => {
    const ids = (view: typeof planning) => quizPicturesAhead(view!).map((p) => p.imageId);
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
    expect(questionScale(withPicture)).toBe("title");
    expect(questionScale(withoutPicture)).toBe("headline");
  });
});
