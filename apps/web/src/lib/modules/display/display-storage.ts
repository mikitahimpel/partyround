import { Option, Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity";
import { defaultAtomRegistry } from "@partyround/atom-svelte";
import {
  DisplayCredentials,
  displayOf,
  storedDisplayAtom,
  type PairingState,
} from "@partyround/client-session";

const STORAGE_KEY = "partyround.display";

const DisplayCredentialsJson = Schema.fromJsonString(DisplayCredentials);
const decodeStored = Schema.decodeUnknownOption(DisplayCredentialsJson);
const encodeStored = Schema.encodeSync(DisplayCredentialsJson);

const storage = (): Storage | null =>
  typeof localStorage === "undefined" || typeof localStorage.getItem !== "function"
    ? null
    : localStorage;

export const readStoredDisplay = (): Option.Option<DisplayCredentials> =>
  Option.flatMap(Option.fromNullishOr(storage()?.getItem(STORAGE_KEY)), decodeStored);

const writeStoredDisplay = (credentials: DisplayCredentials) => {
  const encoded = encodeStored(credentials);
  if (storage()?.getItem(STORAGE_KEY) === encoded) return;
  storage()?.setItem(STORAGE_KEY, encoded);
};

// A reload keeps the same display, so a paired TV goes straight back to its room.
export const startDisplay = (registry: AtomRegistry.AtomRegistry = defaultAtomRegistry()) => {
  registry.set(storedDisplayAtom, readStoredDisplay());
};

export const keepDisplay = (state: PairingState) => {
  Option.map(displayOf(state), writeStoredDisplay);
};
