import { describe, expect, it } from "@effect/vitest";

import {
  CHOICE_ACROSS_MIN_SIZE,
  CHOICE_MIN_SIZE,
  fitChoices,
  fitTitle,
  TITLE_MIN_SIZE,
} from "./choice-fit.ts";

// The TV's stage: 1920 less the 90 pt safe-area sides; the cards' gap and padding.
const stage = { width: 1740, gap: 24, padding: 36, size: 60 };
const GLYPH_EM = 0.64;
const textWidth = (columns: number) => (1740 - 24 * (columns - 1)) / columns - 72;

describe("fitChoices", () => {
  it("keeps four short answers side by side at their size", () => {
    expect(fitChoices({ ...stage, labels: ["Paris", "Athens", "London", "Rome"] })).toEqual({
      columns: 4,
      fontSize: 60,
    });
  });

  it("shrinks all four together to the longest word while they stay 40 pt or more", () => {
    const labels = ["Благородный олень", "Лохматая корова", "Дракон", "Единорог"];
    const fit = fitChoices({ ...stage, labels });
    expect(fit.columns).toBe(4);
    expect(fit.fontSize).toBeGreaterThanOrEqual(CHOICE_ACROSS_MIN_SIZE);
    expect("Благородный".length * GLYPH_EM * fit.fontSize).toBeLessThanOrEqual(textWidth(4));
  });

  it("goes two by two at a large size when four across would drop below 40 pt", () => {
    const labels = [
      "Рождественский календарь",
      "Газетное объявление",
      "Праздничную афишу",
      "Открытку",
    ];
    const fit = fitChoices({ ...stage, labels });
    expect(fit.columns).toBe(2);
    expect(fit.fontSize).toBe(60);
  });

  it("shrinks below the design size only as far as the minimum", () => {
    const fit = fitChoices({ ...stage, labels: ["Достопримечательностями", "A", "B", "C"] });
    expect(fit.columns).toBe(2);
    expect(fit.fontSize).toBeGreaterThanOrEqual(CHOICE_MIN_SIZE);
    expect("Достопримечательностями".length * GLYPH_EM * fit.fontSize).toBeLessThanOrEqual(
      textWidth(2),
    );
  });

  it("makes rows of three for five or six answers when they fit", () => {
    const labels = ["Mars", "Venus", "Earth", "Jupiter", "Saturn"];
    expect(fitChoices({ ...stage, labels }).columns).toBe(3);
  });
});

describe("fitTitle", () => {
  const question = "Какое животное является национальным символом Шотландии?";

  it("keeps a question at its design size when it fits its lines", () => {
    expect(
      fitTitle({ text: "Which planet has the most moons?", width: 1100, lines: 3, size: 84 }),
    ).toEqual({ fontSize: 84, lines: 3 });
  });

  it("shrinks a long question to fit its lines, not below 48 pt", () => {
    const fit = fitTitle({ text: question, width: 700, lines: 3, size: 84 });
    expect(fit.fontSize).toBeLessThan(84);
    expect(fit.fontSize).toBeGreaterThanOrEqual(TITLE_MIN_SIZE);
    expect(fit.lines).toBe(3);
  });

  it("takes another line at the minimum rather than cut a question short", () => {
    const long = "Что традиционно вешают в Дании на дверь за 24 дня до Рождества, отсчитывая дни?";
    const fit = fitTitle({ text: long, width: 560, lines: 3, size: 60 });
    expect(fit.fontSize).toBe(TITLE_MIN_SIZE);
    expect(fit.lines).toBeGreaterThan(3);
    expect(fit.lines).toBeLessThanOrEqual(5);
  });
});
