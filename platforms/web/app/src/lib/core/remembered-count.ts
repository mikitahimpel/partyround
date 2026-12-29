/**
 * How many items a list showed last time, kept in the browser so the next first load draws
 * that many skeleton rows (or the empty state) and the page does not jump when data arrives.
 * Storage can be missing or blocked (private mode, previews); then lists use their default.
 */
const STORAGE_PREFIX = "partyround.count.";

export const rememberedCount = (key: string): number | undefined => {
  try {
    const stored = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (stored === null) return undefined;
    const count = Number.parseInt(stored, 10);
    return Number.isNaN(count) ? undefined : count;
  } catch {
    return undefined;
  }
};

export const rememberCount = (key: string, count: number): void => {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, String(count));
  } catch {
    // Nothing to keep without storage; the next load uses the default count.
  }
};

// Past a screenful of rows a longer skeleton changes nothing the host can see.
const MAX_SKELETON_ITEMS = 8;

export interface SkeletonPlan {
  readonly count: number;
  /** The list was empty last time, so loading takes the empty state's footprint. */
  readonly expectEmpty: boolean;
}

export const skeletonPlan = (key: string, fallback: number): SkeletonPlan => {
  const count = rememberedCount(key);
  if (count === undefined) return { count: fallback, expectEmpty: false };
  return { count: Math.min(Math.max(count, 1), MAX_SKELETON_ITEMS), expectEmpty: count === 0 };
};
