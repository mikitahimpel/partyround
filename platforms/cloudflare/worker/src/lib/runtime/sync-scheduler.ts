import { Layer, Scheduler } from "effect";

// Effect's default scheduler resumes fibers on a timer, and on Workers a timer belongs to the
// request that set it and is dropped when that request ends. Effect therefore recommends its sync
// scheduler for every runtime shared across requests (the Worker edge, each Durable Object): it
// resumes fibers through microtasks. See `Scheduler.MixedScheduler` in effect.
export const syncScheduler = new Scheduler.MixedScheduler("sync");

export const SyncSchedulerLive = Layer.succeed(Scheduler.Scheduler, syncScheduler);
