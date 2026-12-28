import { onDestroy } from "svelte";
import { Effect, type Exit } from "effect";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";
import { fromAtom } from "./from-atom.svelte";
import { getAtomRegistry } from "./registry";

export interface AtomAction<Arg, A, E> {
  readonly result: AsyncResult.AsyncResult<A, E>;
  readonly isRunning: boolean;
  readonly trigger: (arg: Arg) => Promise<Exit.Exit<A, E>>;
  readonly reset: () => void;
}

// The action atom stays mounted for the component's life, so a dispatch survives until it
// settles even when nothing renders its result.
export const useAtomAction = <Arg, A, E>(
  atom: Atom.AtomResultFn<Arg, A, E>,
  registry: AtomRegistry.AtomRegistry = getAtomRegistry(),
): AtomAction<Arg, A, E> => {
  onDestroy(registry.mount(atom));
  const value = fromAtom(atom, registry);
  const settled = AtomRegistry.getResult(registry, atom, { suspendOnWaiting: true });
  return {
    get result() {
      return value.current;
    },
    get isRunning() {
      return value.current.waiting;
    },
    trigger: (arg) => {
      registry.set(atom, arg);
      return Effect.runPromiseExit(settled);
    },
    reset: () => registry.set(atom, Atom.Reset),
  };
};
