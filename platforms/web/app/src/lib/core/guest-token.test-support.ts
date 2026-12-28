export const NOW = Date.UTC(2026, 11, 28, 17, 0);
export const HOUR_SECONDS = 60 * 60;

const base64Url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/** A token shaped like the server's; the signature is never checked on the client. */
export const guestToken = (name: string, expiresInSeconds: number, now = NOW) => {
  const issuedAt = Math.floor(now / 1000);
  const payload = {
    sub: "guest-1",
    name,
    guest: true,
    iat: issuedAt,
    exp: issuedAt + expiresInSeconds,
  };
  return `prg.${base64Url(JSON.stringify(payload))}.signature`;
};
