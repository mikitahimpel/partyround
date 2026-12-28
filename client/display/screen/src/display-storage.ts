import { Option, Schema } from "effect";
import { DisplayCredentials, displayOf, type PairingState } from "@partyround/client-session";

const STORAGE_KEY = "partyround.display";

/** A key-value store that survives app restarts: `Settings` (NSUserDefaults) on tvOS. */
export interface KeyValueStore {
  readonly read: (key: string) => unknown;
  readonly write: (key: string, value: string) => void;
}

const CredentialsJson = Schema.fromJsonString(DisplayCredentials);
const decodeStored = Schema.decodeUnknownOption(CredentialsJson);
const encodeStored = Schema.encodeSync(CredentialsJson);

export const readStoredDisplay = (store: KeyValueStore): Option.Option<DisplayCredentials> =>
  decodeStored(store.read(STORAGE_KEY));

const writeIfChanged = (store: KeyValueStore, credentials: DisplayCredentials) => {
  const encoded = encodeStored(credentials);
  if (store.read(STORAGE_KEY) === encoded) {
    return;
  }
  store.write(STORAGE_KEY, encoded);
};

// An empty value decodes to nothing, so the next start asks for a new pairing code.
const NO_DISPLAY = "";

export const forgetStoredDisplay = (store: KeyValueStore): void =>
  store.write(STORAGE_KEY, NO_DISPLAY);

export const keepDisplay = (store: KeyValueStore, pairing: PairingState) => {
  Option.map(displayOf(pairing), (credentials) => writeIfChanged(store, credentials));
};
