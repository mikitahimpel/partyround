import { render, screen } from "@testing-library/svelte";
import { describe, expect, test } from "vitest";
import { rulebooks } from "@partyround/games";
import GameGuideRow from "./game-guide-row.svelte";

describe("GameGuideRow", () => {
  test("says how the game goes from its rulebook, with the full rules one tap away", () => {
    const guide = rulebooks.quiz.guides.en;

    render(GameGuideRow, { props: { gameId: "quiz" } });

    expect(screen.getByText("How to play Quiz")).toBeTruthy();
    // The closed row's one line, and the same text in full at the open card's width.
    expect(screen.getAllByText(guide.summary)).toHaveLength(2);
    expect(screen.getByText(guide.host)).toBeTruthy();
    expect(screen.getByText(guide.scoring)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Full rules" })).toBeTruthy();
  });
});
