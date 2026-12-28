const sessionCookieNames = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
  "__Host-better-auth.session_token",
] as const;

type CookieReader = {
  readonly get: (name: string) => string | undefined;
};

export const getBetterAuthSessionCookie = (cookies: CookieReader): string | undefined => {
  for (const name of sessionCookieNames) {
    const value = cookies.get(name);
    if (value) return value;
  }
};
