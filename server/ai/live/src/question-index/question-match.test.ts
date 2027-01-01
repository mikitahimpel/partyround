import { describe, expect, it } from "vitest";
import { findRepeats, keyQuestion, normalizeText, repeatReason } from "./question-match";

const keyed = (question: string, answer: string) => keyQuestion({ question, answer });

describe("normalizeText", () => {
  it("folds case, «ё», punctuation and spacing", () => {
    expect(normalizeText("  Кто написал «Ёжика в тумане»?! ")).toBe("кто написал ежика в тумане");
    expect(normalizeText("What's   the capital—of France?")).toBe("what s the capital of france");
  });
});

describe("repeatReason", () => {
  const known = keyed("What is the capital of France?", "Paris");

  it("finds the same question written another way", () => {
    expect(repeatReason(keyed("what is the CAPITAL of France", "Paris"), known)).toBe(
      "same-question",
    );
  });

  it("finds a question with the same specific answer", () => {
    expect(repeatReason(keyed("Where is the Louvre?", "paris"), known)).toBe("same-answer");
  });

  it("does not count a short or numeric answer as a repeat on its own", () => {
    const year = keyed("When did Apollo 11 land?", "1969");
    expect(repeatReason(keyed("When was Woodstock held?", "1969"), year)).toBeUndefined();
    const yes = keyed("Is a tomato a fruit?", "Yes");
    expect(repeatReason(keyed("Do penguins live in Antarctica?", "Yes"), yes)).toBeUndefined();
  });

  it("finds nearly the same words across word endings", () => {
    const russian = keyed("Какой город является столицей Франции?", "Париж");
    const reworded = keyed("Какой город является столицей Франции сегодня?", "Парижем");
    expect(repeatReason(reworded, russian)).toBe("similar");
  });

  it("lets a different question on the same theme through", () => {
    expect(repeatReason(keyed("What is the capital of Spain?", "Madrid"), known)).toBeUndefined();
  });
});

describe("findRepeats", () => {
  it("checks every candidate against the known ones and the earlier candidates", () => {
    const known = [keyed("What is the capital of France?", "Paris")];
    const repeats = findRepeats(known, [
      { question: "What is the capital of Spain?", answer: "Madrid" },
      { question: "What is the capital of France?", answer: "Paris" },
      { question: "Which city is Spain's capital?", answer: "Madrid" },
    ]);
    expect(repeats).toEqual([
      { index: 1, reason: "same-question", repeats: "What is the capital of France?" },
      { index: 2, reason: "same-answer", repeats: "What is the capital of Spain?" },
    ]);
  });
});
