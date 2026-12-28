import { describe, expect, it } from "vitest";

import { pluralOf } from "./ui-locale";

const points = {
  en: { one: "point", other: "points" },
  ru: { one: "очко", few: "очка", many: "очков", other: "очка" },
} as const;

describe("pluralOf", () => {
  it("picks English's two forms", () => {
    expect(pluralOf("en", 1, points.en)).toBe("point");
    expect(pluralOf("en", 0, points.en)).toBe("points");
    expect(pluralOf("en", 21, points.en)).toBe("points");
  });

  it("follows Russian's one, few and many, the teens included", () => {
    const forms = [1, 2, 5, 11, 12, 14, 21, 22, 25, 101, 111, 0].map((count) =>
      pluralOf("ru", count, points.ru),
    );
    expect(forms).toEqual([
      "очко",
      "очка",
      "очков",
      "очков",
      "очков",
      "очков",
      "очко",
      "очка",
      "очков",
      "очко",
      "очков",
      "очков",
    ]);
  });
});
