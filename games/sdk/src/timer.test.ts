import { describe, expect, it } from "vitest";
import {
  applyTimerCommands,
  cancel,
  dueTimers,
  nextTimerAt,
  pauseTimers,
  resumeTimers,
  schedule,
} from "./timer";

describe("timers as data", () => {
  it("schedules, replaces and cancels by id", () => {
    const pending = applyTimerCommands([], [schedule("a", 10, "x"), schedule("b", 5, "y")]);
    const replaced = applyTimerCommands(pending, [schedule("a", 20, "z"), cancel("b")]);
    expect(replaced).toEqual([{ id: "a", at: 20, input: "z" }]);
  });

  it("finds due timers and the next deadline", () => {
    const pending = applyTimerCommands([], [schedule("a", 10, 1), schedule("b", 30, 2)]);
    expect(dueTimers(pending, 10).map((timer) => timer.id)).toEqual(["a"]);
    expect(nextTimerAt(pending)).toBe(10);
    expect(nextTimerAt([])).toBeUndefined();
  });

  it("gives paused timers back the time they had left", () => {
    const pending = applyTimerCommands([], [schedule("a", 1_500, "x")]);
    const paused = pauseTimers(pending, 1_000);
    expect(resumeTimers(paused, 61_000)).toEqual([{ id: "a", at: 61_500, input: "x" }]);
  });
});
