import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import TeamScoreboard from "./team-scoreboard.svelte";

describe("TeamScoreboard", () => {
  test("renders teams sorted by score", () => {
    render(TeamScoreboard, {
      props: {
        teams: [
          {
            teamId: "t1",
            teamName: "Losers",
            score: 10,
            members: [{ name: "Alice", score: 10 }],
          },
          {
            teamId: "t2",
            teamName: "Winners",
            score: 30,
            members: [
              { name: "Bob", score: 20 },
              { name: "Charlie", score: 10 },
            ],
          },
        ],
      },
    });

    const teamNames = screen.getAllByText(/Winners|Losers/);
    expect(teamNames[0].textContent).toBe("Winners");
    expect(teamNames[1].textContent).toBe("Losers");
  });

  test("renders custom title", () => {
    render(TeamScoreboard, {
      props: {
        teams: [
          {
            teamId: "t1",
            teamName: "Team A",
            score: 10,
            members: [{ name: "Alice", score: 10 }],
          },
        ],
        title: "Final Team Results",
      },
    });

    expect(screen.getByText("Final Team Results")).toBeTruthy();
  });

  test("shows team scores and member scores", () => {
    render(TeamScoreboard, {
      props: {
        teams: [
          {
            teamId: "t1",
            teamName: "Alpha",
            score: 25,
            members: [
              { name: "Alice", score: 15 },
              { name: "Bob", score: 10 },
            ],
          },
        ],
      },
    });

    expect(screen.getByText("25")).toBeTruthy();
    expect(screen.getByText("Alice")).toBeTruthy();
    expect(screen.getByText("15")).toBeTruthy();
    expect(screen.getByText("Bob")).toBeTruthy();
    expect(screen.getByText("10")).toBeTruthy();
  });

  test("renders default title", () => {
    render(TeamScoreboard, {
      props: {
        teams: [],
      },
    });

    expect(screen.getByText("Team scoreboard")).toBeTruthy();
  });
});
