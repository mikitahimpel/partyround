import { Option } from "effect";
import {
  cookieFallbackAtom,
  credentialsAtom,
  sessionConfigAtom,
  type Credentials,
} from "@partyround/client-session";
import { defaultAtomRegistry } from "@partyround/atom-svelte";
import { guestClaims, isGuestToken, rememberGuestName } from "./guest";

const TOKEN_KEY = "authToken";
const USER_ID_KEY = "userId";
const API_PATH = "/api";

const storage = (): Storage | null =>
  typeof localStorage === "undefined" || typeof localStorage.getItem !== "function"
    ? null
    : localStorage;

const readStored = (): Option.Option<Credentials> => {
  const userId = storage()?.getItem(USER_ID_KEY);
  if (!userId) return Option.none();
  return Option.some({ userId, token: storage()?.getItem(TOKEN_KEY) ?? null });
};

// A null token is written as none: the API client drops a refused token and keeps the account.
const writeStored = (credentials: Credentials) => {
  storage()?.setItem(USER_ID_KEY, credentials.userId);
  if (credentials.token) storage()?.setItem(TOKEN_KEY, credentials.token);
  else storage()?.removeItem(TOKEN_KEY);
};

const clearStored = () => {
  storage()?.removeItem(USER_ID_KEY);
  storage()?.removeItem(TOKEN_KEY);
};

// The browser keeps credentials in localStorage; the session package only sees the atom, and
// storage follows the atom, so a token the API client drops is gone after a reload too. An
// account's token has better-auth's session cookie behind it; a guest's has nothing.
export const startClientSession = (registry = defaultAtomRegistry()) => {
  const origin = globalThis.location?.origin ?? "http://localhost";
  registry.set(sessionConfigAtom, { apiUrl: `${origin}${API_PATH}` });
  registry.set(credentialsAtom, readStored());
  registry.set(
    cookieFallbackAtom,
    Option.some((token: string) => !isGuestToken(token)),
  );
  // The server renders without storage and must not gather a subscription per request.
  if (storage() === null) return;
  registry.subscribe(credentialsAtom, (credentials) =>
    Option.match(credentials, { onNone: clearStored, onSome: writeStored }),
  );
};

export const saveCredentials = (credentials: Credentials, registry = defaultAtomRegistry()) => {
  writeStored(credentials);
  registry.set(credentialsAtom, Option.some(credentials));
};

export const clearCredentials = (registry = defaultAtomRegistry()) => {
  clearStored();
  registry.set(credentialsAtom, Option.none());
};

export const currentCredentials = (registry = defaultAtomRegistry()) =>
  registry.get(credentialsAtom);

/** Ends a guest's session on this device, keeping the name so the join form can offer it. */
export const forgetGuest = (registry = defaultAtomRegistry()) => {
  const token = Option.getOrNull(currentCredentials(registry))?.token ?? null;
  if (isGuestToken(token)) {
    Option.map(guestClaims(token), (claims) => rememberGuestName(claims.name));
  }
  clearCredentials(registry);
};
