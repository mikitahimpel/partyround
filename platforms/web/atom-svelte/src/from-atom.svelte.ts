import { createSubscriber } from "svelte/reactivity";
import type { Atom, AtomRegistry } from "effect/reactivity";
import { getAtomRegistry } from "./registry";

export interface AtomValue<A> {
  readonly current: A;
}

export const fromAtom = <A>(
  atom: Atom.Atom<A>,
  registry: AtomRegistry.AtomRegistry = getAtomRegistry(),
): AtomValue<A> => {
  const subscribe = createSubscriber((update) => registry.subscribe(atom, update));
  return {
    get current() {
      subscribe();
      return registry.get(atom);
    },
  };
};
