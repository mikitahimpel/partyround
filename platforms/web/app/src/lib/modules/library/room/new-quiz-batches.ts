// A quiz is asked for in parts, so the host sees it grow ("5 of 12") and no single request is
// long enough to hang: a part of four is a short answer for the model.
export const QUIZ_PART_SIZE = 4;
// The server makes at least this many questions a request.
export const MIN_PART_SIZE = 3;
// A part that takes longer than this is given up on, and the host may try again.
export const PART_TIMEOUT_MS = 60_000;
// A part may come back short (a broken or repeated question is left out); this many extra
// parts fill the gap before the quiz is handed over as it is.
const EXTRA_PARTS = 2;

/** How many questions each part asks for: as even as possible, none below the server's minimum. */
export const partSizes = (total: number): ReadonlyArray<number> => {
  let parts = Math.max(1, Math.ceil(total / QUIZ_PART_SIZE));
  while (parts > 1 && Math.floor(total / parts) < MIN_PART_SIZE) parts -= 1;
  const base = Math.floor(total / parts);
  const larger = total % parts;
  return Array.from({ length: parts }, (_, index) => base + (index < larger ? 1 : 0));
};

export type PartOutcome<Q> =
  | { readonly _tag: "Made"; readonly questions: ReadonlyArray<Q> }
  | { readonly _tag: "Failed" };

export interface MakeInParts<Q> {
  readonly total: number;
  /** Questions kept from an earlier try; the parts only fill what is missing. */
  readonly kept: ReadonlyArray<Q>;
  readonly ask: (count: number) => Promise<PartOutcome<Q>>;
  /** Stops a part that ran out of time, so its answer is not waited for. */
  readonly cancel: () => void;
  readonly keyOf: (question: Q) => string;
  readonly onProgress: (made: ReadonlyArray<Q>) => void;
  readonly timeoutMs?: number;
}

export type QuizOutcome<Q> =
  | { readonly _tag: "Done"; readonly questions: ReadonlyArray<Q> }
  | { readonly _tag: "Failed"; readonly questions: ReadonlyArray<Q>; readonly timedOut: boolean };

const TIMED_OUT = Symbol("timed out");

const withTimeout = <A>(promise: Promise<A>, ms: number): Promise<A | typeof TIMED_OUT> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
};

// Two parts may bring the same question; the quiz keeps it once.
const addNew = <Q>(made: ReadonlyArray<Q>, fresh: ReadonlyArray<Q>, keyOf: (q: Q) => string) => {
  const seen = new Set(made.map(keyOf));
  const added = fresh.filter((question) => {
    const key = keyOf(question);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...made, ...added];
};

/** Asks for the quiz part by part until it is full, a part fails, or a part runs out of time. */
export const makeInParts = async <Q>(input: MakeInParts<Q>): Promise<QuizOutcome<Q>> => {
  const timeoutMs = input.timeoutMs ?? PART_TIMEOUT_MS;
  let made = input.kept.slice(0, input.total);
  const planned = partSizes(input.total).length + EXTRA_PARTS;
  for (let part = 0; part < planned && made.length < input.total; part++) {
    const missing = input.total - made.length;
    const size = Math.max(MIN_PART_SIZE, Math.min(QUIZ_PART_SIZE, missing));
    const outcome = await withTimeout(input.ask(size), timeoutMs);
    if (outcome === TIMED_OUT) {
      input.cancel();
      return { _tag: "Failed", questions: made, timedOut: true };
    }
    if (outcome._tag === "Failed") return { _tag: "Failed", questions: made, timedOut: false };
    made = addNew(made, outcome.questions, input.keyOf).slice(0, input.total);
    input.onProgress(made);
  }
  return { _tag: "Done", questions: made };
};
