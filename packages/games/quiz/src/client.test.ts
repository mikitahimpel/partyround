import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-core";
import type { PublicQuizQuestion } from "@partyround/schema";
import { projectQuizClient } from "./client";

const seat = (playerId: string): Seat => ({
  playerId,
  name: playerId.toUpperCase(),
  role: "guest",
  presence: "online",
  readiness: "ready",
});

const question = (id: string, position: number): PublicQuizQuestion => ({
  id,
  question: id,
  controlType: "single-select",
  options: [],
  difficulty: "easy",
  position,
});

const context = { viewer: "ana", seats: [seat("ana"), seat("ben")] };
const answer = (userId: string, questionId: string, points: number) => ({
  questionId,
  userId,
  answeredAt: 1,
  isCorrect: points > 0,
  points,
});

describe("quiz client projection", () => {
  it("follows the open question and who answered it", () => {
    const model = projectQuizClient(
      {
        _tag: "Answering",
        round: 1,
        teams: [],
        questions: [question("q2", 1), question("q1", 0)],
        answers: [{ questionId: "q2", userId: "ben", answeredAt: 1 }],
        index: 1,
      },
      context,
    );
    expect(model.currentQuestion?.id).toBe("q2");
    expect(model.answeredPlayerIds).toEqual(["ben"]);
    expect(model.myAnswer).toBeUndefined();
  });

  it("scores players and teams when the round is over", () => {
    const model = projectQuizClient(
      {
        _tag: "RoundOver",
        round: 1,
        teams: [{ id: "t1", name: "Owls", playerIds: ["ana", "ben"] }],
        questions: [question("q1", 0)],
        answers: [answer("ana", "q1", 10), answer("ben", "q1", 0)],
      },
      context,
    );
    expect(model.scores).toEqual([
      { playerId: "ana", name: "ANA", score: 10, correctCount: 1, totalCount: 1 },
      { playerId: "ben", name: "BEN", score: 0, correctCount: 0, totalCount: 1 },
    ]);
    expect(model.teamStandings[0]?.score).toBe(10);
  });
});
