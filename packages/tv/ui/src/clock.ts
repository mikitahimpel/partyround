const MILLIS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

export const secondsUntil = (endsAt: number, now: number): number =>
  Math.max(Math.ceil((endsAt - now) / MILLIS_PER_SECOND), 0);

/** `m:ss`, read from across a room faster than a bare second count past a minute. */
export const clockLabel = (seconds: number): string => {
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(2, "0");
  return `${minutes}:${rest}`;
};

/** A start countdown never shows "0": the moment it runs out, it says go. */
export const countdownLabel = (seconds: number): string => (seconds > 0 ? String(seconds) : "Go!");
