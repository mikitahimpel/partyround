import { getContext, hasContext, setContext } from "svelte";
import { AtomRegistry } from "effect/reactivity";

const REGISTRY_KEY = Symbol("atom-registry");

let fallback: AtomRegistry.AtomRegistry | undefined;

// One registry per app; a component tree may inject its own (tests, previews).
export const defaultAtomRegistry = (): AtomRegistry.AtomRegistry => {
  fallback ??= AtomRegistry.make();
  return fallback;
};

export const setAtomRegistry = (registry: AtomRegistry.AtomRegistry) =>
  setContext(REGISTRY_KEY, registry);

export const getAtomRegistry = (): AtomRegistry.AtomRegistry =>
  hasContext(REGISTRY_KEY) ? getContext(REGISTRY_KEY) : defaultAtomRegistry();
