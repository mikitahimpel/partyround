import { Cause, Option } from "effect";
import type { AccountSignIn, SignInProvider } from "@partyround/protocol-auth";

/** One way to sign in, as a row of the account screen. */
export type MethodRow = {
  readonly provider: SignInProvider;
  /** The account row to unlink; null when this method is not linked. */
  readonly methodId: string | null;
  /** Unlinking it would still leave a way to sign in. */
  readonly canUnlink: boolean;
};

export type AccountView = {
  readonly email: string;
  readonly emailVerified: boolean;
  readonly rows: ReadonlyArray<MethodRow>;
  readonly canLinkGoogle: boolean;
  readonly canSetPassword: boolean;
  /** The session may still change sign-in methods without signing in again. */
  readonly recent: boolean;
  /** The address is unconfirmed and this server can send the confirmation link. */
  readonly canConfirmEmail: boolean;
  /** Only one method is linked, so nothing can be unlinked. */
  readonly lastMethod: boolean;
};

/** Why an account action failed, as far as the screen tells failures apart. */
export type AccountFailure = "recent-sign-in" | "other";

const RECENT_SIGN_IN_TAG = "RecentSignInRequired";
// better-auth's code when linking Google from a session that is too old.
const SESSION_NOT_FRESH = "SESSION_NOT_FRESH";

const fieldOf = (error: unknown, field: string): unknown =>
  typeof error === "object" && error !== null && field in error
    ? (error as Record<string, unknown>)[field]
    : undefined;

export const accountFailureOf = (cause: Cause.Cause<unknown>): AccountFailure =>
  Option.match(Cause.findErrorOption(cause), {
    onNone: () => "other",
    onSome: (error) =>
      fieldOf(error, "_tag") === RECENT_SIGN_IN_TAG || fieldOf(error, "code") === SESSION_NOT_FRESH
        ? "recent-sign-in"
        : "other",
  });

const PROVIDER_ORDER: ReadonlyArray<SignInProvider> = ["password", "google"];

/** The account screen for `signIn`, at `now` in epoch milliseconds. */
export const accountViewOf = (signIn: AccountSignIn, now: number): AccountView => {
  const linked = new Map(signIn.methods.map((method) => [method.provider, method.id]));
  const canUnlink = signIn.methods.length > 1;
  // Google appears unlinked only where it can be linked; a linked one always shows.
  const shown = PROVIDER_ORDER.filter(
    (provider) => linked.has(provider) || provider !== "google" || signIn.googleAvailable,
  );
  const rows = shown.map((provider): MethodRow => {
    const methodId = linked.get(provider) ?? null;
    return { provider, methodId, canUnlink: methodId !== null && canUnlink };
  });
  return {
    email: signIn.email,
    emailVerified: signIn.emailVerified,
    rows,
    canLinkGoogle: signIn.googleAvailable && !linked.has("google"),
    canSetPassword: !linked.has("password"),
    recent: now < signIn.recentSignInEndsAt,
    canConfirmEmail: !signIn.emailVerified && signIn.emailAvailable,
    lastMethod: signIn.methods.length <= 1,
  };
};
