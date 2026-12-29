import { describe, expect, it } from "vitest";
import { authoringGuide } from "./content";
import { BID_NAME, BOARD_NAME, GIFT_NAME } from "./name";
import { BoardRulebook } from "./rulebook";
import { BUILT_IN_SETS } from "./sets";

// Board is an original game. It never borrows a TV show's name or its special cells' names,
// which belong to their rights holders, in any language.
const BORROWED = /своя игра|jeopardy|кот в мешке|аукцион/i;

describe("Board's names", () => {
  it("are its own: «Табло» in Russian, Board in English", () => {
    expect(BOARD_NAME).toEqual({ en: "Board", ru: "Табло" });
  });

  it("borrow no show's name anywhere a player or an assistant reads", () => {
    const texts = [
      ...Object.values(BOARD_NAME),
      ...Object.values(GIFT_NAME),
      ...Object.values(BID_NAME),
      BoardRulebook.title,
      BoardRulebook.summary,
      BoardRulebook.rules,
      authoringGuide,
      JSON.stringify(BUILT_IN_SETS),
    ];
    for (const text of texts) expect(text).not.toMatch(BORROWED);
  });
});
