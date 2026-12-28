import type { Violation } from "./workspace.ts";

export const formatViolation = (violation: Violation): string =>
  `${violation.path}:${violation.line}  rule ${violation.rule}  ${violation.message}`;

export const formatSummary = (violations: ReadonlyArray<Violation>): string => {
  const count = violations.length;
  if (count === 0) {
    return "dependency rules: no violations";
  }
  return `dependency rules: ${count} violation${count === 1 ? "" : "s"}`;
};
