import { describe, expect, test } from "vitest";
import { chatConfigOf, quizConfigOf, type QuizSetupDraft } from "./quiz-setup-config";

const draft = (primaryTheme: string): QuizSetupDraft => ({
  primaryTheme,
  category: "art",
  difficulty: "medium",
  questionCount: 10,
  teamMode: "ffa",
});

describe("quiz setup config", () => {
  test("trims the theme", () => {
    expect(quizConfigOf(draft("  Art  ")).primaryTheme).toBe("Art");
  });

  test("the chat goes without settings until a theme is typed", () => {
    expect(chatConfigOf(draft(""))).toBeUndefined();
    expect(chatConfigOf(draft("   "))).toBeUndefined();
  });

  test("with a theme, the chat sends the form's settings", () => {
    expect(chatConfigOf(draft("Art"))).toEqual(quizConfigOf(draft("Art")));
  });
});
