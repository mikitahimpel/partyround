import type { AtomRegistry } from "effect/reactivity";
import { defaultAtomRegistry } from "@partyround/atom-svelte";
import { storedDisplayAtom } from "@partyround/client-session";
import { readStoredDisplay, type KeyValueStore } from "@partyround/client-display";

const hasLocalStorage = () =>
  typeof localStorage !== "undefined" && typeof localStorage.getItem === "function";

/** The browser's `localStorage`, or nothing where it is unavailable (private modes, tests). */
export const browserStore: KeyValueStore = {
  read: (key) => (hasLocalStorage() ? localStorage.getItem(key) : null),
  write: (key, value) => {
    if (hasLocalStorage()) {
      localStorage.setItem(key, value);
    }
  },
};

// A reload keeps the same display, so a paired screen goes straight back to its room.
export const startDisplay = (registry: AtomRegistry.AtomRegistry = defaultAtomRegistry()) => {
  registry.set(storedDisplayAtom, readStoredDisplay(browserStore));
};
