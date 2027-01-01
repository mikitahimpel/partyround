import { describe, expect, test } from "vitest";
import { createRawSnippet } from "svelte";
import { fireEvent, render, screen } from "@testing-library/svelte";
import WalkthroughEntry from "./walkthrough-entry.svelte";

const questions = createRawSnippet(() => ({
  render: () => "<ol><li>First question</li><li>Second question</li></ol>",
}));

describe("WalkthroughEntry", () => {
  test("offers the game's questions on its own card and opens them in a sheet", async () => {
    render(WalkthroughEntry, { count: 2, children: questions });
    expect(screen.getByRole("heading", { name: "Going through the answers" })).toBeTruthy();
    expect(screen.getByText("2 questions")).toBeTruthy();
    expect(screen.queryByText("First question")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("First question")).toBeTruthy();
  });

  test("counts a single question in the singular", () => {
    render(WalkthroughEntry, { count: 1, children: questions });
    expect(screen.getByText("1 question")).toBeTruthy();
  });
});
