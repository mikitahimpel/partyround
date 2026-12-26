const MILLIS_PER_SECOND = 1000;

export type Countdown = {
  readonly remainingSeconds: number;
  readonly fractionLeft: number;
};

export function countdown(startedAt: number, endsAt: number, nowMs: number): Countdown {
  const totalMs = Math.max(endsAt - startedAt, 1);
  const remainingMs = Math.min(Math.max(endsAt - nowMs, 0), totalMs);
  return {
    remainingSeconds: Math.ceil(remainingMs / MILLIS_PER_SECOND),
    fractionLeft: remainingMs / totalMs,
  };
}
