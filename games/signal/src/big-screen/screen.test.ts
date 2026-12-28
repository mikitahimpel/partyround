import { describe, expect, it } from "vitest";
import { demoPictureIds, demoSeats, type StageScreen } from "@partyround/game-sdk/screen";
import { CLUES_PER_ROUND } from "../rules";
import { signalDemo } from "./demo";
import {
  cluePointsFor,
  clueSlots,
  guesserTokens,
  lockedLabel,
  signalEyebrow,
  signalScreen,
} from "./screen";

const [choosing, sending, firstClue, secondClue, over] = signalDemo.map((beat) => beat(0));
const scene = { seats: demoSeats, timerEndsAt: null, locale: "en" } as const;
const russianScene = { ...scene, locale: "ru" } as const;

const playOf = (screen: StageScreen) => {
  if (screen._tag !== "Play") throw new Error(`expected Play, got ${screen._tag}`);
  return screen;
};

describe("signal big screen", () => {
  it("leaves the sender out of the guessers and lights those who locked in", () => {
    if (secondClue?._tag !== "Revealing" || sending?._tag !== "Sending") {
      throw new Error("demo order changed");
    }
    const tokens = guesserTokens(secondClue, demoSeats);
    expect(tokens.map((token) => token.playerId)).toEqual(["p-ben", "p-chloe", "p-dev", "p-emi"]);
    expect(lockedLabel(tokens, "en")).toBe("1 of 4 locked in");
    expect(lockedLabel(tokens, "ru")).toBe("Зафиксировали: 1 из 4");
    expect(lockedLabel(guesserTokens(sending, demoSeats), "en")).toBe("0 of 4 locked in");
  });

  it("labels each moment for the header", () => {
    expect(signalEyebrow(choosing!, "en")).toBe("Choosing a deck");
    expect(signalEyebrow(firstClue!, "en")).toBe("Round 1 of 5 · clue 1 of 3");
    expect(signalEyebrow(firstClue!, "ru")).toBe("Раунд 1 из 5 · подсказка 1 из 3");
  });

  it("names the sender while clues are picked", () => {
    const { heading, footer } = playOf(signalScreen(sending!, scene));
    expect(heading.title).toBe("Ana is picking clues");
    expect(footer).toMatchObject({ _tag: "Tokens", note: "Waiting for Ana's first clue" });
  });

  it("speaks Russian when the screen does", () => {
    const { heading } = playOf(signalScreen(sending!, russianScene));
    expect(heading.title).toBe("Ana выбирает подсказки");
  });

  it("deals clues face up as they come and keeps the rest face down", () => {
    const deal = playOf(signalScreen(firstClue!, scene)).body[0];
    if (deal?._tag !== "Deal") throw new Error("expected the clue cards");
    expect(deal.cards.map((card) => [card.badge, card.value])).toEqual([
      ["+3", "Steam"],
      ["+2", undefined],
      ["+1", undefined],
    ]);
  });

  it("stands the signal out, fades the rest and lists who scored", () => {
    const { heading, body, footer } = playOf(signalScreen(over!, scene));
    const words = body[1];
    if (words?._tag !== "Choices") throw new Error("expected the words");
    expect(words.items.map((item) => item.state)).toEqual([
      "chosen",
      "faded",
      "faded",
      "faded",
      "faded",
      "faded",
    ]);
    expect(heading.aside).toMatchObject([
      { _tag: "Picture", image: { imageId: demoPictureIds.kettle } },
    ]);
    expect(footer).toMatchObject({
      _tag: "Awards",
      awards: [
        { playerId: "p-ana", points: 3 },
        { playerId: "p-ben", points: 2 },
        { playerId: "p-chloe", points: 1 },
      ],
    });
  });

  it("shows the signal's picture only once the round is over", () => {
    expect("targetImage" in firstClue!).toBe(false);
  });
});

describe("clue cards", () => {
  it("deals one card per clue, each worth less than the last", () => {
    const points = clueSlots.map(cluePointsFor);
    expect(points).toHaveLength(CLUES_PER_ROUND);
    expect([...points].sort((a, b) => b - a)).toEqual(points);
  });
});
