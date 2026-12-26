import { describe, expect, it } from "vitest";
import type { Lock } from "../schema/state";
import { addAwards, awardRound, lockPoints, rankStandings, senderPoints } from "./scoring";

const lock = (playerId: string, afterClue: 1 | 2 | 3, correct: boolean): Lock => ({
  playerId,
  candidateIndex: 0,
  afterClue,
  correct,
});

describe("Signal scoring", () => {
  it("pays 3, 2 and 1 for a correct lock after clue 1, 2 and 3", () => {
    expect([1, 2, 3].map((after) => lockPoints(lock("a", after as 1 | 2 | 3, true)))).toEqual([
      3, 2, 1,
    ]);
  });

  it("pays nothing for a wrong lock", () => {
    expect(lockPoints(lock("a", 1, false))).toBe(0);
  });

  it("pays the Sender 1 per correct guesser and 2 more for a correct first-clue lock", () => {
    expect(senderPoints([lock("a", 2, true), lock("b", 3, true)])).toBe(2);
    expect(senderPoints([lock("a", 1, true), lock("b", 3, true)])).toBe(4);
  });

  it("pays the Sender nothing when nobody guessed, even after an early wrong lock", () => {
    expect(senderPoints([])).toBe(0);
    expect(senderPoints([lock("a", 1, false), lock("b", 2, false)])).toBe(0);
  });

  it("awards every player, including guessers who never locked", () => {
    const awards = awardRound(["s", "a", "b", "c"], "s", [lock("a", 1, true), lock("b", 2, false)]);
    expect(awards).toEqual([
      { playerId: "s", points: 3 },
      { playerId: "a", points: 3 },
      { playerId: "b", points: 0 },
      { playerId: "c", points: 0 },
    ]);
    const scores = addAwards(
      [
        { playerId: "s", points: 1 },
        { playerId: "a", points: 0 },
      ],
      awards,
    );
    expect(scores).toEqual([
      { playerId: "s", points: 4 },
      { playerId: "a", points: 3 },
    ]);
  });

  it("ranks by points and lets ties share a place", () => {
    const standings = rankStandings([
      { playerId: "a", points: 3 },
      { playerId: "b", points: 7 },
      { playerId: "c", points: 7 },
      { playerId: "d", points: 1 },
    ]);
    expect(standings.map((standing) => [standing.playerId, standing.rank])).toEqual([
      ["b", 1],
      ["c", 1],
      ["a", 3],
      ["d", 4],
    ]);
  });
});
