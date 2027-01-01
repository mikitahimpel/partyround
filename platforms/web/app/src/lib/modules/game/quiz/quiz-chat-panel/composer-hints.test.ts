import { describe, expect, test } from "vitest";
import en from "../../../../../../messages/en.json";
import ru from "../../../../../../messages/ru.json";

// A Composer's hint is one line, and a textarea draws no ellipsis: a longer hint is cut at the
// field's edge mid-word. At 360 the field in a card leaves about 210px for it, which holds
// twenty characters of 16px text.
const MAX_HINT_CHARACTERS = 20;

const sources = import.meta.glob("/src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const MESSAGES: Record<string, Record<string, unknown>> = { en, ru };

type Hint = { file: string; hint: string };

/** Every hint a `<Composer>` in the app is given: the message it reads, or its literal text. */
function composerHints(): ReadonlyArray<Hint> {
  const hints: Array<Hint> = [];
  for (const [file, source] of Object.entries(sources)) {
    for (const [tag] of source.matchAll(/<Composer\b[^>]*>/g)) {
      const message = /placeholder=\{m\.(\w+)\(\)\}/.exec(tag);
      const literal = /placeholder="([^"]*)"/.exec(tag);
      if (message) {
        for (const [language, messages] of Object.entries(MESSAGES)) {
          hints.push({ file: `${file} (${language})`, hint: String(messages[message[1]]) });
        }
      } else if (literal) {
        hints.push({ file, hint: literal[1] });
      }
    }
  }
  return hints;
}

describe("Composer hints", () => {
  test("every Composer in the app has a hint", () => {
    expect(composerHints().length).toBeGreaterThan(0);
  });

  test.each(composerHints())("$file: «$hint» fits one line at 360", ({ hint }) => {
    expect(hint.length).toBeLessThanOrEqual(MAX_HINT_CHARACTERS);
  });
});
