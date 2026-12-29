import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { checkDraft, emptyDraft, exportFile, importFile } from "./pack-draft";
import { describePath } from "./pack-issues";

const rolesDraft = () => ({
  ...emptyDraft("who-am-i", "en"),
  title: " Heroes ",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }] },
});

describe("pack draft", () => {
  it("accepts a valid draft and trims its title", () => {
    const checked = checkDraft(rolesDraft());
    expect(Result.getOrThrow(checked)).toMatchObject({ gameId: "who-am-i", title: "Heroes" });
  });

  it("reports the title and each broken field with its path", () => {
    const draft = {
      ...rolesDraft(),
      title: "",
      content: { roles: [{ name: "A" }, { name: "a" }] },
    };
    const checked = checkDraft(draft);
    const issues = Result.isFailure(checked) ? checked.failure : [];
    expect(issues.map((issue) => describePath(issue.path))).toEqual(["Title", "Role 2 · Name"]);
  });

  it("lists every broken field at once", () => {
    const draft = { ...rolesDraft(), content: { roles: [{ name: "" }, { name: "" }] } };
    const checked = checkDraft(draft);
    expect(Result.isFailure(checked) && checked.failure).toHaveLength(2);
  });

  it("starts every game with an editable empty draft that still needs filling", () => {
    for (const gameId of ["quiz", "who-am-i", "signal", "board"] as const) {
      expect(Result.isFailure(checkDraft({ ...emptyDraft(gameId, "en"), title: "New" }))).toBe(
        true,
      );
    }
  });

  it("round-trips a pack through its JSON file", () => {
    const draft = Result.getOrThrow(checkDraft(rolesDraft()));
    const imported = importFile(exportFile(draft));
    expect(Result.getOrThrow(imported)).toMatchObject({ title: "Heroes", gameId: "who-am-i" });
    expect(Result.isFailure(importFile("not json"))).toBe(true);
  });

  it("reads a nested path as a person would", () => {
    expect(describePath(["content", "questions", 2, "correctAnswers", 0])).toBe(
      "Question 3 · Correct answer 1",
    );
  });
});
