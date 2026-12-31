import { describe, expect, it } from "vitest";
import { seoUrls } from "./seo-urls";

const ORIGIN = "https://partyround.test";

describe("seoUrls", () => {
  it("makes a Russian page canonical at its /ru address", () => {
    expect(seoUrls("/claude", "ru", ORIGIN).canonical).toBe(`${ORIGIN}/ru/claude`);
    expect(seoUrls("/", "ru", ORIGIN).canonical).toBe(`${ORIGIN}/ru`);
  });

  it("keeps an English page at its own address", () => {
    expect(seoUrls("/claude", "en", ORIGIN).canonical).toBe(`${ORIGIN}/claude`);
    expect(seoUrls("/", "en", ORIGIN).canonical).toBe(`${ORIGIN}/`);
  });

  it("lists the same alternates in both languages, English as x-default", () => {
    const expected = {
      alternates: [
        { locale: "en", href: `${ORIGIN}/` },
        { locale: "ru", href: `${ORIGIN}/ru` },
      ],
      xDefault: `${ORIGIN}/`,
    };
    expect(seoUrls("/", "ru", ORIGIN)).toMatchObject(expected);
    expect(seoUrls("/", "en", ORIGIN)).toMatchObject(expected);
  });
});
