import { ApiClient } from "./api-client";
import { forViewer, keptQuery } from "./query-cache";

// Every change to the sign-in methods refreshes the account screen through this key.
export const ACCOUNT_SIGN_IN_KEY = "account-sign-in";

export const accountSignInAtom = forViewer(
  ApiClient.query("account", "signIn", { reactivityKeys: [ACCOUNT_SIGN_IN_KEY], ...keptQuery }),
);

export const setPasswordAtom = ApiClient.mutation("account", "setPassword");

export const unlinkSignInMethodAtom = ApiClient.mutation("account", "unlink");

export const sendVerificationEmailAtom = ApiClient.mutation("account", "sendVerification");
