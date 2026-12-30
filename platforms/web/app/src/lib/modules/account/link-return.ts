/** The account screen, where linking Google starts and returns. */
export const ACCOUNT_PATH = "/app/account";

// Marks a return from Google on the account screen; better-auth adds `error` when it failed.
const LINK_PARAM = "link";
const LINK_GOOGLE = "google";

// better-auth's codes for a link it refused.
const EMAIL_MISMATCH = "email_does_not_match";
const LINKED_ELSEWHERE = "account_already_linked_to_different_user";

export type LinkOutcome = "linked" | "email-mismatch" | "linked-elsewhere" | "failed";

/** Where Google sends the browser back after linking, on this origin. */
export const linkReturnUrls = (origin: string) => {
  const url = new URL(ACCOUNT_PATH, origin);
  url.searchParams.set(LINK_PARAM, LINK_GOOGLE);
  return { callbackURL: url.toString(), errorCallbackURL: url.toString() };
};

/** How a return from Google to the account screen went, if this page load is one. */
export const linkOutcomeOf = (search: Pick<URLSearchParams, "get">): LinkOutcome | null => {
  if (search.get(LINK_PARAM) !== LINK_GOOGLE) return null;
  const error = search.get("error");
  if (error === null) return "linked";
  if (error === EMAIL_MISMATCH) return "email-mismatch";
  if (error === LINKED_ELSEWHERE) return "linked-elsewhere";
  return "failed";
};
