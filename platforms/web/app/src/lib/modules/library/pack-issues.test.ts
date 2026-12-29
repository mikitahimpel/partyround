import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { checkDraft, emptyDraft, type EditorDraft } from "./pack-draft";
import { describePath, type FieldIssue } from "./pack-issues";

const words = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}${index}`);

const issuesOf = (draft: EditorDraft): ReadonlyArray<FieldIssue> => {
  const checked = checkDraft(draft);
  return Result.isFailure(checked) ? checked.failure : [];
};

// What the editor shows: where, then what to do.
const shown = (draft: EditorDraft) =>
  issuesOf(draft).map((issue) => [describePath(issue.path), issue.message]);

const deckDraft = (candidates: ReadonlyArray<string>, clues: ReadonlyArray<string>) => ({
  ...emptyDraft("signal", "en"),
  title: "Kitchen",
  content: { deck: { id: "kitchen", title: "Kitchen", locale: "en", candidates, clues } },
});

describe("pack issues in the author's words", () => {
  it("counts the words a deck still needs, not characters", () => {
    expect(shown(deckDraft(["Pan"], words("Hot", 16)))).toEqual([
      ["", "Add 5 more candidates (6 needed)"],
    ]);
    expect(shown(deckDraft(words("Pan", 6), words("Hot", 15)))).toEqual([
      ["", "Add 1 more clue (16 needed)"],
    ]);
  });

  it("says how many to remove from a list that is too long", () => {
    const roles = words("Role", 122).map((name) => ({ name }));
    const draft = { ...emptyDraft("who-am-i", "en"), title: "Many", content: { roles } };
    expect(shown(draft)).toEqual([["", "Remove 2 roles (120 at most)"]]);
  });

  it("names the field and asks to fill in or shorten text", () => {
    const draft = {
      ...emptyDraft("who-am-i", "en"),
      title: "",
      content: { roles: [{ name: " " }, { name: "x".repeat(81) }] },
    };
    expect(shown(draft)).toEqual([
      ["Title", "Give the pack a title"],
      ["Role 1 · Name", "Fill this in"],
      ["Role 2 · Name", "Shorten to 80 characters (now 81)"],
    ]);
  });

  it("keeps a game's own plain-words rule and points at the question", () => {
    const question = {
      id: "q1",
      question: "Capital of France?",
      controlType: "single-select",
      options: [{ id: "a", label: "Paris" }],
      correctAnswers: ["a"],
      difficulty: "easy",
    };
    const draft = { ...emptyDraft("quiz", "en"), title: "Q", content: { questions: [question] } };
    expect(shown(draft)).toEqual([["Question 1", "A choice question needs 2 or more options"]]);
  });

  it("reads a nested path as a person would", () => {
    expect(describePath(["content", "questions", 2, "correctAnswers", 0])).toBe(
      "Question 3 · Correct answer 1",
    );
    expect(describePath(["content", "deck", "title"])).toBe("Deck name");
    expect(describePath(["content", "deck", "candidates"])).toBe("");
  });
});
