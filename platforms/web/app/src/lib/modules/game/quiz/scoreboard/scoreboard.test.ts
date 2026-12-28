import { describe, test, expect } from "vitest";
import { render, screen, within } from "@testing-library/svelte";
import Scoreboard from "./scoreboard.svelte";

describe("Scoreboard", () => {
  test("renders entries sorted by score", () => {
    render(Scoreboard, {
      props: {
        entries: [
          { name: "alice", score: 10, correctCount: 1, totalCount: 3 },
          { name: "bob", score: 30, correctCount: 3, totalCount: 3 },
          { name: "charlie", score: 20, correctCount: 2, totalCount: 3 },
        ],
      },
    });

    const scoreboard = screen.getByText("Scoreboard").closest("[data-slot='card']");
    expect(scoreboard).toBeTruthy();

    const names = within(scoreboard as HTMLElement).getAllByText(/alice|bob|charlie/);
    expect(names[0].textContent).toBe("bob");
    expect(names[1].textContent).toBe("charlie");
    expect(names[2].textContent).toBe("alice");
  });

  test("renders custom title", () => {
    render(Scoreboard, {
      props: {
        entries: [{ name: "alice", score: 10, correctCount: 1, totalCount: 1 }],
        title: "Final Results",
      },
    });

    expect(screen.getByText("Final Results")).toBeTruthy();
  });

  test("shows score and count", () => {
    render(Scoreboard, {
      props: {
        entries: [{ name: "alice", score: 25, correctCount: 5, totalCount: 10 }],
      },
    });

    const score = screen.getAllByText((_, el) => {
      if (!el) return false;
      const normalized = el.textContent?.replace(/\s+/g, " ").trim();
      return normalized === "25 pts";
    });
    expect(score.length).toBeGreaterThan(0);
    expect(screen.getByText("5/10 correct")).toBeTruthy();
  });
});
