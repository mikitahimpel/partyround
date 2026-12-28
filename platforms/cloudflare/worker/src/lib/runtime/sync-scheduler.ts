import { Layer, Scheduler } from "effect";

// Effect's default scheduler queues fiber work behind one timer. On Workers a timer belongs to the
// request that set it and is dropped when that request ends, so a fiber of another request whose
// work was queued behind it never resumes and the request hangs until the client gives up. Every
// runtime shared across requests (the Worker edge, each Durable Object) runs on this scheduler,
// which dispatches through microtasks instead. See `Scheduler.MixedScheduler` in effect.
export const syncScheduler = new Scheduler.MixedScheduler("sync");

export const SyncSchedulerLive = Layer.succeed(Scheduler.Scheduler, syncScheduler);
