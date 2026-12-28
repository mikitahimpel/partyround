import { normalizeAuthRedirect } from "../auth-intent";

/** The page that turns the cookie Google's sign-in left into the app's credentials. */
export const GOOGLE_RETURN_PATH = "/login/google";
/** Query flag the login page reads to say the Google sign-in did not finish. */
export const GOOGLE_ERROR_PARAM = "google";

/** Where Google's sign-in returns, on this origin, keeping where the user was headed. */
export const googleReturnUrls = (origin: string, redirectTo: string | null) => {
  const callback = new URL(GOOGLE_RETURN_PATH, origin);
  callback.searchParams.set("redirectTo", normalizeAuthRedirect(redirectTo));
  const error = new URL("/login", origin);
  error.searchParams.set("error", GOOGLE_ERROR_PARAM);
  if (redirectTo) error.searchParams.set("redirectTo", redirectTo);
  return { callbackURL: callback.toString(), errorCallbackURL: error.toString() };
};
