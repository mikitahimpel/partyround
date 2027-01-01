import { describe, expect, it, vi } from "vitest";
import { makeInParts, partSizes, type PartOutcome } from "./new-quiz-batches";

const questionsFrom = (start: number, count: number) =>
  Array.from({ length: count }, (_, index) => `Q${start + index}`);

const made = (questions: ReadonlyArray<string>): PartOutcome<string> => ({
  _tag: "Made",
  questions,
});

// Answers each part with the next canned outcome; a part past the list never answers.
const asking = (outcomes: ReadonlyArray<PartOutcome<string>>) => {
  const asked: Array<number> = [];
  const ask = (count: number) => {
    asked.push(count);
    const outcome = outcomes[asked.length - 1];
    if (outcome === undefined) return new Promise<PartOutcome<string>>(() => {});
    return Promise.resolve(outcome);
  };
  return { ask, asked };
};

const run = (
  outcomes: ReadonlyArray<PartOutcome<string>>,
  overrides: { total?: number; kept?: ReadonlyArray<string>; timeoutMs?: number } = {},
) => {
  const { ask, asked } = asking(outcomes);
  const progress: Array<number> = [];
  const cancel = vi.fn();
  const outcome = makeInParts({
    total: overrides.total ?? 12,
    kept: overrides.kept ?? [],
    ask,
    cancel,
    keyOf: (question) => question,
    onProgress: (sofar) => progress.push(sofar.length),
    timeoutMs: overrides.timeoutMs ?? 1_000,
  });
  return { outcome, asked, progress, cancel };
};

describe("partSizes", () => {
  it("splits a quiz into even parts of about four, none under three", () => {
    expect(partSizes(12)).toEqual([4, 4, 4]);
    expect(partSizes(10)).toEqual([4, 3, 3]);
    expect(partSizes(5)).toEqual([5]);
    expect(partSizes(3)).toEqual([3]);
    expect(partSizes(30).reduce((sum, size) => sum + size, 0)).toBe(30);
  });
});

describe("makeInParts", () => {
  it("asks part by part and reports how many are ready", async () => {
    const test = run([
      made(questionsFrom(1, 4)),
      made(questionsFrom(5, 4)),
      made(questionsFrom(9, 4)),
    ]);
    expect(await test.outcome).toEqual({ _tag: "Done", questions: questionsFrom(1, 12) });
    expect(test.asked).toEqual([4, 4, 4]);
    expect(test.progress).toEqual([4, 8, 12]);
  });

  it("fills a short or repeated part with one more", async () => {
    const test = run(
      [made(questionsFrom(1, 4)), made(["Q1", "Q5", "Q6"]), made(questionsFrom(7, 4))],
      { total: 8 },
    );
    expect(await test.outcome).toEqual({ _tag: "Done", questions: questionsFrom(1, 8) });
    expect(test.asked).toEqual([4, 4, 3]);
  });

  it("gives up on a part that never answers, cancels it and keeps what was made", async () => {
    vi.useFakeTimers();
    try {
      const test = run([made(questionsFrom(1, 4))], { timeoutMs: 60_000 });
      await vi.advanceTimersByTimeAsync(60_000);
      expect(await test.outcome).toEqual({
        _tag: "Failed",
        questions: questionsFrom(1, 4),
        timedOut: true,
      });
      expect(test.cancel).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops on a failed part, and a retry asks only for what is missing", async () => {
    const first = await run([made(questionsFrom(1, 4)), { _tag: "Failed" }]).outcome;
    expect(first).toMatchObject({ _tag: "Failed", timedOut: false });
    const retry = run([made(questionsFrom(5, 4)), made(questionsFrom(9, 4))], {
      kept: first.questions,
    });
    expect(await retry.outcome).toEqual({ _tag: "Done", questions: questionsFrom(1, 12) });
    expect(retry.asked).toEqual([4, 4]);
  });
});
