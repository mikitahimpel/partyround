import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/svelte";
import Podium from "./podium.svelte";
import { rankByScore, splitPodium } from "@partyround/game-core";
import type { Standing } from "./podium/standings";

const standing = (name: string, score: number): Standing => ({ id: name, name, score });

const placesFor = (standings: ReadonlyArray<Standing>) =>
  splitPodium(rankByScore(standings)).podium;

describe("Podium", () => {
  test("ranks the top three with the winner first", () => {
    const standings = [
      standing("Bob", 40),
      standing("Cara", 60),
      standing("Alice", 30),
      standing("Dan", 10),
    ];
    render(Podium, { props: { places: placesFor(standings) } });

    const names = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(names).toEqual(["Cara", "Bob", "Alice"]);
    expect(screen.getByText("Winner")).toBeTruthy();
    expect(screen.getByText("20 pts behind winner")).toBeTruthy();
  });

  test("shows tied players together on one shared place", () => {
    const standings = [standing("Ana", 7), standing("Cleo", 7), standing("Ben", 2)];
    render(Podium, { props: { places: placesFor(standings) } });

    expect(screen.getByText("Shared win")).toBeTruthy();
    expect(screen.queryByText("Place 2")).toBeNull();
    expect(screen.getByText("Place 3")).toBeTruthy();
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Ana",
      "Cleo",
      "Ben",
    ]);
  });

  test("shows a game's own result text instead of points", () => {
    const standings = [
      { ...standing("Ana", 1), scoreText: "Guessed" },
      { ...standing("Ben", 1), scoreText: "Guessed" },
      { ...standing("Cleo", 0), scoreText: "Not guessed" },
    ];
    render(Podium, { props: { places: placesFor(standings) } });

    expect(screen.getByText("Guessed")).toBeTruthy();
    expect(screen.getByText("Not guessed")).toBeTruthy();
    expect(screen.getByText("Shared win")).toBeTruthy();
    expect(screen.queryByText("pts")).toBeNull();
  });
});
