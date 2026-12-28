import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import TeamList from "./team-list.svelte";

describe("TeamList", () => {
  test("renders teams with player names", () => {
    render(TeamList, {
      props: {
        teams: [
          { id: "t1", name: "Team Alpha", playerNames: ["Alice", "Bob"] },
          { id: "t2", name: "Team Beta", playerNames: ["Charlie"] },
        ],
      },
    });

    expect(screen.getByText("Team Alpha")).toBeTruthy();
    expect(screen.getByText("Team Beta")).toBeTruthy();
    expect(screen.getByText("Alice")).toBeTruthy();
    expect(screen.getByText("Bob")).toBeTruthy();
    expect(screen.getByText("Charlie")).toBeTruthy();
  });

  test("renders custom title", () => {
    render(TeamList, {
      props: {
        teams: [{ id: "t1", name: "Team A", playerNames: ["Alice"] }],
        title: "Your Teams",
      },
    });

    expect(screen.getByText("Your Teams")).toBeTruthy();
  });

  test("renders default title", () => {
    render(TeamList, {
      props: {
        teams: [{ id: "t1", name: "Team A", playerNames: ["Alice"] }],
      },
    });

    expect(screen.getByText("Teams")).toBeTruthy();
  });
});
