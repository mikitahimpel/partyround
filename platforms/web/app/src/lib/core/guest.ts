import { Cause, Option } from "effect";
import type { Credentials } from "@partyround/client-session";

// A guest joins a room with only a name. The server signs a `prg.<payload>.<signature>` token
// (server/auth/src/guest-token.ts) and keeps no row, so the browser is the only place that
// remembers the guest. The client reads the payload without verifying it: it only decides where
// to send the guest, and the server still checks the signature on every call.
const GUEST_TOKEN_PREFIX = "prg.";
const LAST_NAME_KEY = "guestName";
const MILLIS_PER_SECOND = 1000;

type GuestClaims = { readonly name: string; readonly expiresAt: number };

const storage = (): Storage | null =>
  typeof localStorage === "undefined" || typeof localStorage.getItem !== "function"
    ? null
    : localStorage;

const decodeBase64Url = (value: string): string => {
  const padded = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

const parseClaims = (encodedPayload: string): Option.Option<GuestClaims> => {
  try {
    const payload: unknown = JSON.parse(decodeBase64Url(encodedPayload));
    if (typeof payload !== "object" || payload === null) return Option.none();
    const { name, exp } = payload as Record<string, unknown>;
    if (typeof name !== "string" || typeof exp !== "number") return Option.none();
    return Option.some({ name, expiresAt: exp * MILLIS_PER_SECOND });
  } catch {
    return Option.none();
  }
};

export const isGuestToken = (token: string | null): token is string =>
  token !== null && token.startsWith(GUEST_TOKEN_PREFIX);

export const isGuest = (credentials: Option.Option<Credentials>): boolean =>
  Option.match(credentials, {
    onNone: () => false,
    onSome: ({ token }) => isGuestToken(token),
  });

/** The name and expiry a guest token carries, or none when it cannot be read. */
export const guestClaims = (token: string): Option.Option<GuestClaims> => {
  if (!isGuestToken(token)) return Option.none();
  const encodedPayload = token.slice(GUEST_TOKEN_PREFIX.length).split(".")[0] ?? "";
  return parseClaims(encodedPayload);
};

/** A guest token the server will refuse: unreadable, or past its expiry. */
export const isGuestTokenStale = (token: string, now = Date.now()): boolean =>
  Option.match(guestClaims(token), {
    onNone: () => true,
    onSome: (claims) => claims.expiresAt <= now,
  });

export const rememberGuestName = (name: string) => {
  storage()?.setItem(LAST_NAME_KEY, name);
};

export const lastGuestName = (): string => storage()?.getItem(LAST_NAME_KEY) ?? "";

const failedWith = (cause: Cause.Cause<unknown>, tag: string): boolean =>
  Option.match(Cause.findErrorOption(cause), {
    onNone: () => false,
    onSome: (error) =>
      typeof error === "object" && error !== null && "_tag" in error && error._tag === tag,
  });

/** True when a request failed because the server no longer accepts the session. */
export const isUnauthorized = (cause: Cause.Cause<unknown>): boolean =>
  failedWith(cause, "Unauthorized");

/** True when a join was refused because the room's game is running. */
export const isGameInProgress = (cause: Cause.Cause<unknown>): boolean =>
  failedWith(cause, "GameInProgress");

/** True when the server has nothing under the asked-for id, such as a room code. */
export const isNotFound = (cause: Cause.Cause<unknown>): boolean => failedWith(cause, "NotFound");
