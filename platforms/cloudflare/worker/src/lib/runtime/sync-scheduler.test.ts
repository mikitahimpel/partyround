import { afterEach, describe, expect, it, vi } from "@effect/vitest";
import { Effect, Scheduler } from "effect";
import { syncScheduler } from "./sync-scheduler";

const YIELDS = 3;
const yieldingWork = Effect.forEach(Array.from({ length: YIELDS }), () => Effect.yieldNow);

describe("syncScheduler", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resumes yielded fibers without a timer, which Workers may drop", async () => {
    const setImmediate = vi.spyOn(globalThis, "setImmediate");

    await Effect.runPromise(
      yieldingWork.pipe(Effect.provideService(Scheduler.Scheduler, syncScheduler)),
    );

    expect(setImmediate).not.toHaveBeenCalled();
  });

  it("differs from the default scheduler, which waits on a timer", async () => {
    const setImmediate = vi.spyOn(globalThis, "setImmediate");

    await Effect.runPromise(yieldingWork);

    expect(setImmediate).toHaveBeenCalled();
  });
});
