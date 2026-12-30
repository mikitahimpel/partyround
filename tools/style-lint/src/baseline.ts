import type { RuleId } from "./rules.ts";
import type { Violation } from "./lint.ts";

/**
 * Violations that were in the code when the lint arrived, counted per file and rule. A file may
 * keep up to its count; one more fails. Counts only go down: when a fix leaves fewer than the
 * baseline holds, the lint asks for the baseline to be rewritten, so the list shrinks with the
 * code and a fixed problem cannot quietly return.
 */
export type Baseline = Readonly<Record<string, Readonly<Partial<Record<RuleId, number>>>>>;

export const countViolations = (violations: ReadonlyArray<Violation>): Baseline => {
  const counts: Record<string, Partial<Record<RuleId, number>>> = {};
  for (const violation of violations) {
    const file = (counts[violation.path] ??= {});
    file[violation.rule] = (file[violation.rule] ?? 0) + 1;
  }
  return counts;
};

/** The baseline as JSON with sorted keys, one file per block, so parallel edits merge cleanly. */
export const formatBaseline = (baseline: Baseline): string => {
  const sorted = Object.fromEntries(
    Object.keys(baseline)
      .sort()
      .map((path) => {
        const rules = baseline[path]!;
        const keys = Object.keys(rules).sort() as Array<RuleId>;
        return [path, Object.fromEntries(keys.map((rule) => [rule, rules[rule]]))];
      }),
  );
  return `${JSON.stringify(sorted, null, 2)}\n`;
};

export interface Comparison {
  /** Violations in a file and rule over the baseline's count: all of them, for context. */
  readonly over: ReadonlyArray<Violation>;
  /** `path rule: baseline → now` for every count that went down. */
  readonly fixed: ReadonlyArray<string>;
}

export const compareWithBaseline = (
  violations: ReadonlyArray<Violation>,
  baseline: Baseline,
): Comparison => {
  const now = countViolations(violations);
  const over = violations.filter((violation) => {
    const allowed = baseline[violation.path]?.[violation.rule] ?? 0;
    return (now[violation.path]![violation.rule] ?? 0) > allowed;
  });
  const fixed = Object.entries(baseline).flatMap(([path, rules]) =>
    Object.entries(rules).flatMap(([rule, allowed]) => {
      const current = now[path]?.[rule as RuleId] ?? 0;
      return current < (allowed ?? 0) ? [`${path} ${rule}: ${allowed} → ${current}`] : [];
    }),
  );
  return { over, fixed };
};
