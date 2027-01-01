import { describe, expect, it } from "vitest";
import { NOBODY } from "@partyround/game-sdk/screen";
import { projectQuizClient } from "./client";
import { Quiz } from "./definition";
import {
  AFTER_RESULTS_HOLD,
  answering,
  applyOk,
  HOST,
  nextQuestion,
  QUESTIONS,
  roundOver,
} from "./fixtures.test-support";
import type { QuizState } from "./schema";

const seat = (playerId: string) => ({
  playerId,
  name: playerId.toUpperCase(),
  role: playerId === HOST ? ("host" as const) : ("guest" as const),
  presence: "online" as const,
  readiness: "ready" as const,
});

const seats = [seat(HOST), seat("ben")];

const scoresOf = (state: QuizState) =>
  projectQuizClient(Quiz.projectDisplay(state), { viewer: NOBODY, seats }).scores.map(
    ({ playerId, score, correctCount, totalCount }) => [playerId, score, correctCount, totalCount],
  );

// Round one: both answer both questions right (20 + 10 each). Round two: only Ana gets q1.
const secondRoundOver = () => {
  const second = applyOk(
    applyOk(roundOver(), HOST, { _tag: "NextRound" }, { now: AFTER_RESULTS_HOLD }),
    HOST,
    {
      _tag: "Configure",
      questions: QUESTIONS,
    },
  );
  const q1 = { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] } as const;
  const firstShown = applyOk(applyOk(second, HOST, q1), "ben", { ...q1, selectedOptionIds: ["b"] });
  const q2 = { _tag: "SubmitAnswer", questionId: "q2", textAnswer: "Rome" } as const;
  const onSecond = nextQuestion(firstShown);
  return nextQuestion(applyOk(applyOk(onSecond, HOST, q2), "ben", q2));
};

describe("quiz rounds", () => {
  it("keeps the points of every round played", () => {
    const over = secondRoundOver();
    expect(over).toMatchObject({ _tag: "RoundOver", round: 2 });
    expect(scoresOf(over)).toEqual([
      [HOST, 50, 3, 4],
      ["ben", 30, 2, 4],
    ]);
  });

  it("still counts them once the host opens the next round", () => {
    const planning = applyOk(
      secondRoundOver(),
      HOST,
      { _tag: "NextRound" },
      {
        now: AFTER_RESULTS_HOLD,
      },
    );
    expect(planning).toMatchObject({ _tag: "Planning", round: 3 });
    expect(scoresOf(planning)).toEqual([
      [HOST, 50, 3, 4],
      ["ben", 30, 2, 4],
    ]);
  });

  it("starts a fresh game from nothing", () => {
    expect(scoresOf(answering())).toEqual([
      [HOST, 0, 0, 2],
      ["ben", 0, 0, 2],
    ]);
  });
});
