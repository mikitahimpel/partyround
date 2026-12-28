import { Option, Result } from "effect";
import { describe, expect, it } from "vitest";
import {
  currentGame,
  noPlan,
  planProgress,
  transitionPlan,
  upcomingGame,
  type NightPlan,
  type PlanEvent,
  type RoomPlan,
} from "./game-night";

const night: NightPlan = {
  gameNightId: "night-1",
  title: "Friday",
  games: [
    { gameId: "quiz", packId: "p1", packTitle: "Pub quiz" },
    { gameId: "signal", packId: "p2", packTitle: "Kitchen deck" },
    { gameId: "who-am-i", packId: "p3", packTitle: "Heroes" },
  ],
};

const BEGIN: PlanEvent = { _tag: "Begin", night };
const ADVANCE: PlanEvent = { _tag: "Advance" };

const run = (events: ReadonlyArray<PlanEvent>): RoomPlan =>
  events.reduce((state, event) => Result.getOrThrow(transitionPlan(state, event)), noPlan);

const rejectionOf = (state: RoomPlan, event: PlanEvent) => {
  const result = transitionPlan(state, event);
  return Result.isFailure(result) ? result.failure.reason : "Accepted";
};

describe("game night plan machine", () => {
  it("begins on the first game", () => {
    const state = run([BEGIN]);
    expect(state).toMatchObject({ _tag: "Playing", index: 0 });
    expect(Option.getOrThrow(currentGame(state)).packTitle).toBe("Pub quiz");
    expect(Option.getOrThrow(upcomingGame(state)).gameId).toBe("signal");
  });

  it("advances game by game and finishes after the last", () => {
    expect(run([BEGIN, ADVANCE])).toMatchObject({ _tag: "Playing", index: 1 });
    const finished = run([BEGIN, ADVANCE, ADVANCE, ADVANCE]);
    expect(finished._tag).toBe("Finished");
    expect(Option.isNone(currentGame(finished))).toBe(true);
  });

  it("rejects what each state cannot do", () => {
    expect(rejectionOf(noPlan, ADVANCE)).toBe("NoPlan");
    expect(rejectionOf(run([BEGIN]), BEGIN)).toBe("AlreadyPlanned");
    expect(rejectionOf(run([BEGIN, ADVANCE, ADVANCE, ADVANCE]), ADVANCE)).toBe("NightOver");
    expect(rejectionOf(run([BEGIN, ADVANCE, ADVANCE, ADVANCE]), BEGIN)).toBe("AlreadyPlanned");
  });

  it("reports progress as game n of total", () => {
    expect(Option.isNone(planProgress(undefined))).toBe(true);
    expect(Option.isNone(planProgress(noPlan))).toBe(true);
    expect(Option.getOrThrow(planProgress(run([BEGIN, ADVANCE])))).toEqual({
      title: "Friday",
      position: 2,
      total: 3,
    });
    expect(Option.getOrThrow(planProgress(run([BEGIN, ADVANCE, ADVANCE, ADVANCE]))).position).toBe(
      3,
    );
  });
});
