import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { QuizPackContent } from "../content";
import { QUIZ_BUILT_IN_PACKS } from "./index";

const PRICES = [100, 200, 300, 400, 500];

describe("Quiz built-in packs", () => {
  it.each(QUIZ_BUILT_IN_PACKS)("$locale passes the pack check", ({ content }) => {
    expect(Result.isSuccess(Schema.decodeUnknownResult(QuizPackContent)(content))).toBe(true);
  });

  it.each(QUIZ_BUILT_IN_PACKS)("$locale fills every theme with five prices", ({ content }) => {
    const themes = Map.groupBy(content.questions, (question) => question.category);
    for (const questions of themes.values()) {
      expect(questions.map((question) => question.points)).toEqual(PRICES);
    }
  });

  it.each(QUIZ_BUILT_IN_PACKS)("$locale keeps the answer off a single letter", ({ content }) => {
    const positions = content.questions.map((question) =>
      question.options.findIndex((option) => option.id === question.correctAnswers[0]),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(new Set(positions).size).toBeGreaterThan(1);
  });
});
