import { describe, expect, test } from "vitest";
import { isCookieLocalePath, localeHref } from "./locale-href";

describe("links in the reader's language", () => {
  test("public pages keep the Russian prefix", () => {
    expect(localeHref("/login", "ru")).toBe("/ru/login");
    expect(localeHref("/category-quiz-game", "ru")).toBe("/ru/category-quiz-game");
    expect(localeHref("/", "ru")).toBe("/ru/");
  });

  test("English pages stay plain", () => {
    expect(localeHref("/signup", "en")).toBe("/signup");
  });

  test("app and room addresses never take a prefix", () => {
    expect(localeHref("/app/dashboard", "ru")).toBe("/app/dashboard");
    expect(localeHref("/join/ABC123", "ru")).toBe("/join/ABC123");
    expect(isCookieLocalePath("/display?pair=ABC123")).toBe(true);
    expect(isCookieLocalePath("/applause")).toBe(false);
  });
});
