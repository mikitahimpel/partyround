import type { AuditRule, Box } from "./in-page.ts";
import type { Locale, Theme } from "./routes.ts";

/** One finding on one page in one language, width and theme. */
export interface Finding {
  readonly route: string;
  readonly rule: AuditRule;
  readonly element: string;
  readonly detail: string;
  readonly locale: Locale;
  readonly width: number;
  readonly theme: Theme;
  readonly box: Box;
  readonly screenshot?: string;
}

/**
 * What makes two findings the same problem: the page, the rule and the element. Width,
 * language and theme are where it shows, not what it is, so one entry covers all of them.
 */
export const signatureOf = (finding: Pick<Finding, "route" | "rule" | "element">): string =>
  `${finding.route} | ${finding.rule} | ${finding.element}`;

/**
 * Known problems, one signature per line, sorted. The audit fails on a signature not in it; a
 * signature that no longer shows is listed for removal (layout findings can depend on data and
 * timing, so a missing one doesn't fail the run).
 */
export type Baseline = ReadonlyArray<string>;

/** The baseline after a run: what the run found, plus the old entries of pages it skipped. */
export const formatBaseline = (
  findings: ReadonlyArray<Finding>,
  previous: Baseline = [],
  auditedRoutes: ReadonlySet<string> = new Set(findings.map((finding) => finding.route)),
): string => {
  const kept = previous.filter((signature) => !auditedRoutes.has(signature.split(" | ")[0] ?? ""));
  const signatures = new Set([...kept, ...findings.map(signatureOf)]);
  return `${JSON.stringify([...signatures].sort(), null, 2)}\n`;
};

export interface Outcome {
  readonly failures: ReadonlyArray<Finding>;
  readonly gone: ReadonlyArray<string>;
}

export const compareWithBaseline = (
  findings: ReadonlyArray<Finding>,
  baseline: Baseline,
  auditedRoutes: ReadonlySet<string>,
): Outcome => {
  const known = new Set(baseline);
  const seen = new Set(findings.map(signatureOf));
  const failures = findings.filter((finding) => !known.has(signatureOf(finding)));
  const gone = baseline.filter((signature) => {
    const route = signature.split(" | ")[0] ?? "";
    return auditedRoutes.has(route) && !seen.has(signature);
  });
  return { failures, gone };
};

export interface RuleCount {
  readonly rule: AuditRule;
  /** Distinct problems (signatures). */
  readonly problems: number;
  /** Distinct problems not in the baseline. */
  readonly failing: number;
}

export const countByRule = (
  findings: ReadonlyArray<Finding>,
  failures: ReadonlyArray<Finding>,
): ReadonlyArray<RuleCount> => {
  const rules = [...new Set(findings.map((finding) => finding.rule))].sort();
  const distinct = (list: ReadonlyArray<Finding>, rule: AuditRule) =>
    new Set(list.filter((finding) => finding.rule === rule).map(signatureOf)).size;
  return rules.map((rule) => ({
    rule,
    problems: distinct(findings, rule),
    failing: distinct(failures, rule),
  }));
};

/** The failing list as one line per problem, with where it shows: what smooth-ui works from. */
export const formatFailures = (failures: ReadonlyArray<Finding>): string => {
  const bySignature = new Map<string, Array<Finding>>();
  for (const finding of failures) {
    const signature = signatureOf(finding);
    bySignature.set(signature, [...(bySignature.get(signature) ?? []), finding]);
  }
  return [...bySignature]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([signature, list]) => {
      const where = [...new Set(list.map((f) => `${f.locale}/${f.width}/${f.theme}`))];
      const first = list[0]!;
      const shown = `${where.slice(0, 4).join(", ")}${where.length > 4 ? ", …" : ""}`;
      return `${signature}\n    ${first.detail}  [${shown}]`;
    })
    .join("\n");
};
