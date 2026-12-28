import { Duration, Effect, Schedule } from "effect";

export const RECONNECT_BASE_MS = 500;
export const RECONNECT_MAX_DELAY_MS = 30_000;
// About five minutes of capped retries before the session gives up and says so.
export const MAX_RECONNECT_ATTEMPTS = 14;

const capDelay = ({ duration }: { readonly duration: Duration.Duration }) =>
  Effect.succeed(Duration.min(duration, Duration.millis(RECONNECT_MAX_DELAY_MS)));

export const reconnectSchedule = Schedule.exponential(Duration.millis(RECONNECT_BASE_MS)).pipe(
  Schedule.jittered,
  Schedule.modifyDelay(capDelay),
  Schedule.upTo({ times: MAX_RECONNECT_ATTEMPTS }),
);
