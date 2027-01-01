import { describe, expect, it } from "vitest";
import { eveningSummaryOf, type PlayedSession } from "./evening-summary";

const score = (playerId: string, points: number) => ({
  playerId,
  name: playerId.toUpperCase(),
  points,
});

const sessions: ReadonlyArray<PlayedSession> = [
  {
    id: "s1",
    gameId: "quiz",
    startedAt: 1_000,
    endedAt: 2_000,
    scores: [score("ana", 5), score("ben", 9)],
  },
  // Left before it finished: no column, but it still counts for the evening's length.
  { id: "s2", gameId: "who-am-i", startedAt: 2_100, endedAt: 2_500 },
  {
    id: "s3",
    gameId: "board",
    startedAt: 2_600,
    endedAt: 4_000,
    scores: [score("ana", 10), score("cleo", 3)],
  },
];

describe("the evening's summary", () => {
  it("gives each scored game a column and each player a total, the leader first", () => {
    const summary = eveningSummaryOf(sessions);
    expect(summary.games.map((game) => game.gameId)).toEqual(["quiz", "board"]);
    expect(summary.rows).toEqual([
      { playerId: "ana", name: "ANA", points: [5, 10], total: 15 },
      { playerId: "ben", name: "BEN", points: [9, null], total: 9 },
      { playerId: "cleo", name: "CLEO", points: [null, 3], total: 3 },
    ]);
    expect(summary.startedAt).toBe(1_000);
    expect(summary.endedAt).toBe(4_000);
  });

  it("puts the evening's totals on the podium, ties sharing a place", () => {
    const tied = eveningSummaryOf([
      { id: "s1", gameId: "quiz", startedAt: 0, scores: [score("ana", 4), score("ben", 4)] },
    ]);
    expect(tied.podium).toHaveLength(1);
    expect(tied.podium[0]?.standings.map((standing) => standing.id)).toEqual(["ana", "ben"]);
  });

  it("is empty for a room that finished no game", () => {
    const summary = eveningSummaryOf([]);
    expect(summary).toMatchObject({ games: [], rows: [], podium: [], startedAt: null });
  });
});
