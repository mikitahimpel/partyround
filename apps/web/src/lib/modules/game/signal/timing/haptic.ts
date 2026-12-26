export type HapticKind = "select" | "commit" | "success" | "failure";

// Vibration patterns in milliseconds; a failure buzzes twice so it reads apart from a commit.
const PATTERNS: Record<HapticKind, ReadonlyArray<number>> = {
  select: [8],
  commit: [16],
  success: [12, 40, 24],
  failure: [24, 60, 24],
};

const canVibrate = () => typeof navigator !== "undefined" && "vibrate" in navigator;

export const haptic = (kind: HapticKind) => {
  if (!canVibrate()) return;
  navigator.vibrate([...PATTERNS[kind]]);
};
