import { describe, expect, it } from "vitest";
import { RULEBOOK_LANGUAGES, type GameGuide } from "@partyround/game-sdk";
import { GameModeId } from "@partyround/schema";
import { rulebooks } from "./rulebooks";

// The outline of a guide: what must match between languages, whatever the words.
const outline = (guide: GameGuide) => ({
  rules: guide.rules.map((section) => ({
    ordered: section.ordered ?? false,
    items: section.items.length,
  })),
  authoring: guide.authoring.items.length,
});

// The one inline mark guides may use; anything else would show as raw characters in the app.
const STRAY_MARKUP = /[_`#*[\]]/;

const textsOf = (guide: GameGuide) => [
  guide.title,
  guide.summary,
  guide.host,
  guide.players,
  guide.scoring,
  guide.screen,
  ...guide.rules.flatMap((section) => [section.heading, ...section.items]),
  guide.authoring.heading,
  ...guide.authoring.items,
];

describe("rulebooks", () => {
  it.each(GameModeId.literals)("%s has the same outline in every language", (id) => {
    const guides = rulebooks[id].guides;
    for (const language of RULEBOOK_LANGUAGES) {
      expect(outline(guides[language])).toEqual(outline(guides.en));
    }
  });

  it.each(GameModeId.literals)("%s writes every text in plain words and **bold**", (id) => {
    for (const language of RULEBOOK_LANGUAGES) {
      for (const text of textsOf(rulebooks[id].guides[language])) {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text.replaceAll("**", "")).not.toMatch(STRAY_MARKUP);
      }
    }
  });

  it.each(GameModeId.literals)("%s gives AI assistants its English rules as markdown", (id) => {
    const rulebook = rulebooks[id];
    expect(rulebook.rules.startsWith(`# ${rulebook.guides.en.title}\n`)).toBe(true);
    expect(rulebook.rules).toContain(`## ${rulebook.guides.en.authoring.heading}`);
    expect(rulebook.summary).toBe(rulebook.guides.en.summary);
  });
});
