import { localizeHref } from "$lib/paraglide/runtime";

export const FORGOT_PASSWORD_PATH = "/login/forgot";
export const RESET_PASSWORD_PATH = "/login/reset";

/**
 * A public auth page in the current language. These pages take their language from the URL
 * first, so a bare `/login/forgot` from a Russian page would open in English.
 */
export const localizedAuthHref = (path: string) => localizeHref(path);

/**
 * Where the emailed reset link lands, in the current language: the inbox's browser may not
 * have the language cookie, so the path carries it.
 */
export const resetPageUrl = (origin: string) =>
  new URL(localizeHref(RESET_PASSWORD_PATH), origin).toString();

export type ResetLink =
  | { readonly _tag: "Token"; readonly token: string }
  | { readonly _tag: "Invalid" };

/** better-auth opens the reset page with `?token=`, or `?error=INVALID_TOKEN` when it expired. */
export const resetLinkOf = (search: Pick<URLSearchParams, "get">): ResetLink => {
  const token = search.get("token");
  if (search.get("error") !== null || token === null || token.length === 0) {
    return { _tag: "Invalid" };
  }
  return { _tag: "Token", token };
};

/** better-auth opens the confirmation page with `?error=` when the link did not work. */
export const emailVerifiedOf = (search: Pick<URLSearchParams, "get">): boolean =>
  search.get("error") === null;
