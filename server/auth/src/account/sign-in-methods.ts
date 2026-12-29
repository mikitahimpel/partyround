import type { SignInMethod, SignInProvider } from "@partyround/protocol-auth";

/**
 * How long after signing in a session may change the account's sign-in methods. Someone who
 * finds a device left signed in cannot attach their own Google account or set a password
 * without signing in again. better-auth's own fresh-session check uses the same window.
 */
export const RECENT_SIGN_IN_SECONDS = 10 * 60;

const RECENT_SIGN_IN_MS = RECENT_SIGN_IN_SECONDS * 1000;

/** An account row as better-auth stores it: one per way to sign in. */
export type LinkedAccount = {
  readonly id: string;
  readonly providerId: string;
};

// better-auth names the email-and-password method "credential".
const PROVIDERS: Readonly<Record<string, SignInProvider>> = {
  credential: "password",
  google: "google",
};

/** The methods the account screen shows; rows of other providers are not sign-in methods. */
export const signInMethodsOf = (accounts: ReadonlyArray<LinkedAccount>): Array<SignInMethod> =>
  accounts.flatMap((account) => {
    const provider = PROVIDERS[account.providerId];
    return provider ? [{ id: account.id, provider }] : [];
  });

export const isRecentSignIn = (signedInAt: Date, now: number): boolean =>
  now - signedInAt.getTime() < RECENT_SIGN_IN_MS;

/** When the window for sensitive changes closes, in epoch milliseconds. */
export const recentSignInEndsAt = (signedInAt: Date): number =>
  signedInAt.getTime() + RECENT_SIGN_IN_MS;
