import { describe, expect, it } from "vitest";
import { demoSeats, type StageScreen } from "@partyround/game-sdk/screen";
import { whoAmIDemo } from "./demo";
import { whoAmIEyebrow, whoAmIScreen, writerTokens, writtenLabel } from "./screen";

const [writing, , firstTurn, laterTurn, over] = whoAmIDemo.map((beat) => beat(0));
const scene = { seats: demoSeats, timerEndsAt: null, locale: "en" } as const;

const cardsOf = (screen: StageScreen) => {
  if (screen._tag !== "Play" || screen.body[0]?._tag !== "People") {
    throw new Error(`expected role cards, got ${screen._tag}`);
  }
  return screen.body[0].entries;
};

describe("who am i big screen", () => {
  it("lights the tokens of players whose role is written", () => {
    const tokens = writerTokens(writing!, demoSeats);
    expect(tokens.filter((token) => token.lit)).toHaveLength(2);
    expect(writtenLabel(tokens, "en")).toBe("2 of 5 written");
  });

  it("labels each moment for the header", () => {
    expect(whoAmIEyebrow(writing!, "en")).toBe("Round 1 · writing");
    expect(whoAmIEyebrow(firstTurn!, "en")).toBe("Round 1 · 0 of 5 guessed");
    expect(whoAmIEyebrow(laterTurn!, "en")).toBe("Round 1 · 2 of 5 guessed");
    expect(whoAmIEyebrow(over!, "en")).toBe("Round 1 · revealed");
  });

  it("shows who writes for whom while roles are written, never the role", () => {
    const screen = whoAmIScreen(writing!, scene);
    if (screen._tag !== "Showcase") throw new Error("expected the writing showcase");
    expect(screen.people.map((person) => [person.text, person.highlight])).toEqual([
      ["wrote for Ana", true],
      ["wrote for Ben", true],
      ["writes for Chloé", false],
      ["writes for Dev", false],
      ["writes for Emi", false],
    ]);
  });

  it("speaks Russian when the screen does", () => {
    expect(whoAmIEyebrow(laterTurn!, "ru")).toBe("Раунд 1 · угадано 2 из 5");
    const screen = whoAmIScreen(laterTurn!, { ...scene, locale: "ru" });
    if (screen._tag !== "Play") throw new Error("expected Play");
    expect(screen.heading.title).toBe("Угадывает Chloé");
  });

  it("tells the room how the last guess went, and keeps the rules before any guess", () => {
    if (laterTurn?._tag !== "Guessing") throw new Error("expected Guessing");
    const detailOf = (view: typeof laterTurn) => {
      const screen = whoAmIScreen(view, scene);
      if (screen._tag !== "Play") throw new Error("expected Play");
      return screen.heading.detail;
    };
    const missed = {
      ...laterTurn,
      lastGuess: { number: 3, playerId: demoSeats[0]!.playerId, guess: "Napoleon", isRight: false },
    };
    const hit = {
      ...laterTurn,
      lastGuess: {
        number: 4,
        playerId: demoSeats[1]!.playerId,
        guess: "Marie Curie",
        isRight: true,
      },
    };
    expect(detailOf(missed)).toBe("Ana: not Napoleon. Now Chloé guesses");
    expect(detailOf(hit)).toBe("Ben is Marie Curie!");
    expect(detailOf({ ...laterTurn, lastGuess: undefined })).toBe(
      "Yes-or-no questions only. Everyone else knows the answer.",
    );
  });

  it("names the guesser and rings their card", () => {
    const screen = whoAmIScreen(laterTurn!, scene);
    if (screen._tag !== "Play") throw new Error("expected Play");
    expect(screen.heading.title).toBe("Chloé is guessing");
    expect(cardsOf(screen).map((card) => card.highlight)).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
  });

  it("hides every unguessed role and shows a portrait only with its name", () => {
    const cards = cardsOf(whoAmIScreen(laterTurn!, scene));
    expect(cards.map((card) => card.text)).toEqual([
      "Frida Kahlo",
      "Batman",
      undefined,
      undefined,
      undefined,
    ]);
    expect(cards.map((card) => card.picture !== undefined)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it("reveals every role once the round is over", () => {
    const cards = cardsOf(whoAmIScreen(over!, scene));
    expect(cards.every((card) => card.text !== undefined && !card.highlight)).toBe(true);
  });
});
