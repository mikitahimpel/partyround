/** Apple-style spring: damping ratio (1 = no overshoot) and response in seconds. */
export type Spring = {
  readonly damping: number;
  readonly response: number;
};

const SETTLE_TOLERANCE = 0.005;
const SAMPLE_STEP_MS = 1;
const MAX_SETTLE_MS = 3000;
const CURVE_POINTS = 48;
const CURVE_DECIMALS = 4;
const MS_PER_SECOND = 1000;

function criticallyDamped(angularFrequency: number, seconds: number): number {
  const decay = Math.exp(-angularFrequency * seconds);
  return 1 - (1 + angularFrequency * seconds) * decay;
}

function underDamped(spring: Spring, angularFrequency: number, seconds: number): number {
  const dampedFrequency = angularFrequency * Math.sqrt(1 - spring.damping ** 2);
  const decayRate = spring.damping * angularFrequency;
  const decay = Math.exp(-decayRate * seconds);
  const oscillation =
    Math.cos(dampedFrequency * seconds) +
    (decayRate / dampedFrequency) * Math.sin(dampedFrequency * seconds);
  return 1 - decay * oscillation;
}

/** Progress (0 → 1, may overshoot) of a spring released from rest. */
export function springProgress(spring: Spring, milliseconds: number): number {
  const angularFrequency = (2 * Math.PI) / spring.response;
  const seconds = milliseconds / MS_PER_SECOND;
  if (spring.damping >= 1) {
    return criticallyDamped(angularFrequency, seconds);
  }
  return underDamped(spring, angularFrequency, seconds);
}

function isUnsettled(spring: Spring, milliseconds: number): boolean {
  return Math.abs(1 - springProgress(spring, milliseconds)) > SETTLE_TOLERANCE;
}

/** Time after which the spring stays within tolerance of its target. */
export function springSettleMs(spring: Spring): number {
  let lastUnsettled = 0;
  for (let milliseconds = 0; milliseconds <= MAX_SETTLE_MS; milliseconds += SAMPLE_STEP_MS) {
    if (isUnsettled(spring, milliseconds)) {
      lastUnsettled = milliseconds;
    }
  }
  return lastUnsettled + SAMPLE_STEP_MS;
}

function curvePoint(spring: Spring, durationMs: number, index: number): string {
  const progress = springProgress(spring, (durationMs * index) / (CURVE_POINTS - 1));
  return String(Number(progress.toFixed(CURVE_DECIMALS)));
}

/** A CSS `linear()` easing that replays the spring over `springSettleMs`. */
export function springToCssEasing(spring: Spring): string {
  const durationMs = springSettleMs(spring);
  const indices = Array.from({ length: CURVE_POINTS }, (_, index) => index);
  const points = indices.map((index) => curvePoint(spring, durationMs, index));
  points[points.length - 1] = "1";
  return `linear(${points.join(", ")})`;
}
