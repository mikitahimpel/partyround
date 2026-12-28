import { AuthError } from "./auth-errors";

const TOKEN_PREFIX = "prg";
const TOKEN_LIFETIME_SECONDS = 24 * 60 * 60;

type GuestTokenPayload = {
  readonly sub: string;
  readonly name: string;
  readonly guest: true;
  readonly iat: number;
  readonly exp: number;
};

const encoder = new TextEncoder();

const encodeBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const decodeBase64Url = (value: string): Uint8Array => {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Invalid base64url value");
  const padded = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
};

const importKey = (secret: string) =>
  crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);

const isGuestPayload = (value: unknown): value is GuestTokenPayload => {
  if (!value || typeof value !== "object") return false;
  const payload = value as Record<string, unknown>;
  return (
    typeof payload.sub === "string" &&
    payload.sub.startsWith("guest-") &&
    typeof payload.name === "string" &&
    payload.name.length >= 1 &&
    payload.name.length <= 40 &&
    payload.guest === true &&
    typeof payload.iat === "number" &&
    Number.isInteger(payload.iat) &&
    typeof payload.exp === "number" &&
    Number.isInteger(payload.exp)
  );
};

const requireSecret = (secret: string | undefined): string => {
  if (!secret || secret.length < 16) {
    throw new AuthError({ message: "Guest authentication is not configured" });
  }
  return secret;
};

type GuestIdentity = { readonly sub: string; readonly name: string };
type SignedGuest = { userId: string; token: string };

const requireDisplayName = (displayName: string) => {
  if (displayName.length < 1 || displayName.length > 40 || !/\S/.test(displayName)) {
    throw new AuthError({ message: "Invalid guest display name" });
  }
};

/** A new guest: a fresh id under the given name, valid for the token lifetime. */
export const createGuestToken = async (
  secret: string | undefined,
  displayName: string,
  now = new Date(),
): Promise<SignedGuest> => {
  requireDisplayName(displayName);
  return signGuest(secret, { sub: `guest-${crypto.randomUUID()}`, name: displayName }, now);
};

/**
 * The same guest (id and name) with a full lifetime from now. Guests keep playing for an evening
 * and come back the next day; renewing keeps their seat, which a new id would lose mid-game.
 */
export const renewGuestToken = async (
  secret: string | undefined,
  guest: GuestIdentity,
  now = new Date(),
): Promise<SignedGuest> => {
  if (!guest.sub.startsWith("guest-")) {
    throw new AuthError({ message: "Only guest sessions can be renewed" });
  }
  requireDisplayName(guest.name);
  return signGuest(secret, guest, now);
};

const signGuest = async (
  secret: string | undefined,
  guest: GuestIdentity,
  now: Date,
): Promise<SignedGuest> => {
  const signingSecret = requireSecret(secret);
  const nowSeconds = Math.floor(now.getTime() / 1000);
  const payload: GuestTokenPayload = {
    sub: guest.sub,
    name: guest.name,
    guest: true,
    iat: nowSeconds,
    exp: nowSeconds + TOKEN_LIFETIME_SECONDS,
  };
  const encodedPayload = encodeBase64Url(encoder.encode(JSON.stringify(payload)));
  const signingInput = `${TOKEN_PREFIX}.${encodedPayload}`;
  const signature = await crypto.subtle.sign(
    "HMAC",
    await importKey(signingSecret),
    encoder.encode(signingInput),
  );

  return {
    userId: payload.sub,
    token: `${signingInput}.${encodeBase64Url(new Uint8Array(signature))}`,
  };
};

export const verifyGuestToken = async (
  secret: string | undefined,
  token: string,
  now = new Date(),
): Promise<GuestTokenPayload | null> => {
  if (!token.startsWith(`${TOKEN_PREFIX}.`)) return null;

  try {
    const signingSecret = requireSecret(secret);
    const parts = token.split(".");
    if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) return null;
    const signingInput = `${parts[0]}.${parts[1]}`;
    const valid = await crypto.subtle.verify(
      "HMAC",
      await importKey(signingSecret),
      decodeBase64Url(parts[2]).buffer as ArrayBuffer,
      encoder.encode(signingInput),
    );
    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));
    if (!isGuestPayload(payload)) return null;
    const nowSeconds = Math.floor(now.getTime() / 1000);
    if (
      payload.exp <= nowSeconds ||
      payload.iat > nowSeconds + 60 ||
      payload.exp <= payload.iat ||
      payload.exp - payload.iat > TOKEN_LIFETIME_SECONDS
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

export const isGuestToken = (token: string): boolean => token.startsWith(`${TOKEN_PREFIX}.`);
