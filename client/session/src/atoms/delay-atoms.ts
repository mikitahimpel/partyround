import { Effect } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";

const passedAfter = Atom.family((ms: number) =>
  Atom.make(Effect.as(Effect.sleep(ms), true), { initialValue: false }),
);

/**
 * False until `ms` have passed since something first read it, then true; it starts over once
 * nothing reads it. A loading state uses it to admit a slow wait.
 */
export const delayPassedAtom = Atom.family((ms: number) =>
  Atom.map(passedAfter(ms), (result) => AsyncResult.getOrElse(result, () => false)),
);
