import { describe, expect, it } from "vitest";
import { categoryLabel } from "./quiz-category";
import { QUIZ_CATEGORIES } from "./quiz-config-options";

describe("categoryLabel", () => {
  it("names every category in words", () => {
    expect(categoryLabel("persons")).toBe("Famous people");
    expect(categoryLabel("general")).toBe("General knowledge");
  });

  it("gives each category its own label", () => {
    const labels = new Set(QUIZ_CATEGORIES.map(categoryLabel));
    expect(labels.size).toBe(QUIZ_CATEGORIES.length);
  });
});
