import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/svelte";
import Podium from "./podium.svelte";

const entries = [
  { name: "Bob", score: 40 },
  { name: "Cara", score: 60 },
  { name: "Alice", score: 30 },
  { name: "Dan", score: 10 },
];

describe("Podium", () => {
  test("ranks the top three with the winner first", () => {
    render(Podium, { props: { entries } });

    const names = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(names).toEqual(["Cara", "Bob", "Alice"]);
    expect(screen.getByText("Winner")).toBeTruthy();
    expect(screen.getByText("20 pts behind winner")).toBeTruthy();
  });

  test("reveal starts at place two and measures the gap to the winner", () => {
    render(Podium, { props: { entries: entries.slice(0, 1), variant: "reveal", winnerScore: 60 } });

    expect(screen.getByText("Place 2")).toBeTruthy();
    expect(screen.queryByText("Winner")).toBeNull();
    expect(screen.getByText("20 pts behind winner")).toBeTruthy();
  });
});
