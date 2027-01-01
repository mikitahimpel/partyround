import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-sdk";
import { projectQuizClient } from "./client";
import { Quiz } from "./definition";
import {
  AFTER_RESULTS_HOLD,
  applyOk,
  HOST,
  onSecond,
  QUESTIONS,
  revealed,
  roundOver,
} from "./fixtures.test-support";
import type { QuizState } from "./schema";

const seats: ReadonlyArray<Seat> = [
  { playerId: HOST, name: "Ana", role: "host", presence: "online", readiness: "ready" },
  { playerId: "ben", name: "Ben", role: "guest", presence: "online", readiness: "ready" },
];

const modelFor = (state: QuizState, viewer = "ben") =>
  projectQuizClient(Quiz.projectPlayer(state, viewer), { viewer, seats });

describe("looking back at shown questions", () => {
  it("has nothing before the first answer is shown", () => {
    expect(modelFor(Quiz.initial({}, { now: 0, seed: 1, players: [] })).history).toEqual([]);
  });

  it("keeps the shown question while the next one is open, the latest first", () => {
    const [latest, ...rest] = modelFor(onSecond()).history;
    expect(rest).toEqual([]);
    expect(latest).toMatchObject({ round: 1, number: 1 });
    expect(latest?.reveal.correctLabels).toEqual(["A"]);
    expect(latest?.reveal.explanation).toBe("A comes first.");
    expect(latest?.reveal.viewerOutcome).toMatchObject({ isCorrect: true, points: 20, given: "A" });
    expect(
      latest?.reveal.outcomes.filter((side) => side.isCorrect).map((side) => side.name),
    ).toEqual(["Ana", "Ben"]);
  });

  it("numbers questions within their round and keeps them into the next round", () => {
    const next = applyOk(roundOver(), HOST, { _tag: "NextRound" }, { now: AFTER_RESULTS_HOLD });
    const second = applyOk(next, HOST, { _tag: "Configure", questions: QUESTIONS });
    const closed = applyOk(second, HOST, { _tag: "CloseQuestion" });
    const history = modelFor(closed).history;
    expect(history.map((entry) => [entry.round, entry.number, entry.key])).toEqual([
      [2, 1, "2:q1"],
      [1, 2, "1:q2"],
      [1, 1, "1:q1"],
    ]);
    expect(history[0]?.reveal.viewerOutcome).toMatchObject({ answered: false, points: 0 });
  });
});

describe("a round's results after the host moved on", () => {
  it("are there once the round is over, and stay in the next round", () => {
    expect(modelFor(revealed()).roundResults).toEqual([]);
    const results = [
      {
        round: 1,
        standings: [
          { sideId: HOST, name: "Ana", score: 30, isViewer: false },
          { sideId: "ben", name: "Ben", score: 30, isViewer: true },
        ],
      },
    ];
    expect(modelFor(roundOver()).roundResults).toEqual(results);
    const next = applyOk(roundOver(), HOST, { _tag: "NextRound" }, { now: AFTER_RESULTS_HOLD });
    expect(modelFor(next).roundResults).toEqual(results);
  });
});
