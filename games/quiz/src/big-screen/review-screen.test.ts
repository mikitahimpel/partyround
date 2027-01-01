import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-sdk";
import type { StageScreen } from "@partyround/game-sdk/screen";
import { Quiz } from "../definition";
import { HOST, roundOver } from "../fixtures.test-support";
import { quizReviewCount, quizReviewEyebrow, quizReviewScreen } from "./screen";

const seats: ReadonlyArray<Seat> = [
  { playerId: HOST, name: "Ana", role: "host", presence: "online", readiness: "ready" },
  { playerId: "ben", name: "Ben", role: "guest", presence: "online", readiness: "ready" },
];
const scene = { seats, timerEndsAt: null, locale: "en" } as const;

const playOf = (screen: StageScreen) => {
  if (screen._tag !== "Play") throw new Error(`expected Play, got ${screen._tag}`);
  return screen;
};

describe("the quiz's review on the big screen", () => {
  const over = Quiz.projectDisplay(roundOver());

  it("goes through every shown question from the first", () => {
    expect(quizReviewCount(over)).toBe(2);
    expect(quizReviewEyebrow(over, 0, "en")).toBe("Going through the answers · 1 of 2");
    expect(quizReviewEyebrow(over, 1, "ru")).toBe("Разбор · 2 из 2");
  });

  it("shows a question as it was revealed: the answer, the explanation and who scored", () => {
    const first = playOf(quizReviewScreen(over, 0, scene));
    expect(first.heading.title).toBe("Pick A");
    expect(first.heading.detail).toBe("A comes first.");
    expect(first.footer).toMatchObject({
      _tag: "Awards",
      awards: [
        { playerId: HOST, points: 20 },
        { playerId: "ben", points: 20 },
      ],
    });
    const second = playOf(quizReviewScreen(over, 1, scene));
    expect(second.body).toEqual([{ _tag: "Placard", text: "Answer: Paris" }]);
  });

  it("shows the game as it ended for an index past the review", () => {
    expect(quizReviewScreen(over, 5, scene)._tag).toBe("Results");
  });
});
