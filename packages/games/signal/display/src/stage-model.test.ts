import { describe, expect, it } from "@effect/vitest";
import { demoPictureIds, demoSeats } from "@partyround/display-model";

import { signalDemo } from "./demo.ts";
import { CLUES_PER_ROUND } from "@partyround/game-signal";

import {
  awardLine,
  cluePointsFor,
  clueSlots,
  guesserTokens,
  lockedLabel,
  signalEyebrow,
} from "./stage-model.ts";

const [choosing, sending, firstClue, secondClue, over] = signalDemo.map((beat) => beat(0));

describe("signal stage model", () => {
  it("leaves the sender out of the guessers and lights those who locked in", () => {
    if (secondClue?._tag !== "Revealing" || sending?._tag !== "Sending") {
      throw new Error("demo order changed");
    }
    const tokens = guesserTokens(secondClue, demoSeats);
    expect(tokens.map((token) => token.name)).toEqual(["Ben", "Chloé", "Dev", "Emi"]);
    expect(lockedLabel(tokens)).toBe("1 of 4 locked in");
    expect(lockedLabel(guesserTokens(sending, demoSeats))).toBe("0 of 4 locked in");
  });

  it("labels each moment for the header", () => {
    expect(signalEyebrow(choosing!)).toBe("Choosing a deck");
    expect(signalEyebrow(firstClue!)).toBe("Round 1 of 5 · clue 1 of 3");
  });

  it("lists who scored in the round", () => {
    if (over?._tag !== "RoundOver") {
      throw new Error("demo order changed");
    }
    expect(awardLine(over, demoSeats)).toBe("Ana +3 · Ben +2 · Chloé +1");
  });

  it("shows the signal's picture only once the round is over", () => {
    if (over?._tag !== "RoundOver") {
      throw new Error("demo order changed");
    }
    expect(over.targetImage?.imageId).toBe(demoPictureIds.kettle);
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
