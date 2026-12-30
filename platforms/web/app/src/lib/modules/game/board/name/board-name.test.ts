import { describe, expect, it } from "vitest";
import en from "../../../../../../messages/en.json";
import ru from "../../../../../../messages/ru.json";

// Board is an original game: no page, button or SEO line borrows a TV show's name.
const BORROWED = /своя игра|jeopardy|кот в мешке|аукцион/i;

describe("the web app's copy", () => {
  it.each([
    ["en", en],
    ["ru", ru],
  ])("in %s names no TV quiz show", (_locale, messages) => {
    expect(JSON.stringify(messages)).not.toMatch(BORROWED);
  });
});
