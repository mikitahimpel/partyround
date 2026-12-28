// Requests have stalled in this Worker for seconds to minutes with almost no CPU used, and the
// invocation logs could not say on what. A request still pending after this long logs where it
// waits, so the next stall names its stage instead of only its wall time.
const STALL_REPORT_MS = 5_000;

const isolateStartedAt = Date.now();
let inFlight = 0;

export type StallState = () => Record<string, unknown>;

/** Resolves as `work` does; logs the request's route and `state()` if it is still pending. */
export const watchStall = <A>(route: string, work: () => Promise<A>, state: StallState) => {
  const startedAt = Date.now();
  inFlight += 1;
  const report = () => {
    const record = {
      message: "Request still pending",
      route,
      waitedMs: Date.now() - startedAt,
      isolateAgeMs: startedAt - isolateStartedAt,
      inFlight,
      ...state(),
    };
    console.warn(JSON.stringify(record));
  };
  const timer = setTimeout(report, STALL_REPORT_MS);
  const settle = () => {
    clearTimeout(timer);
    inFlight -= 1;
  };
  return work().finally(settle);
};
