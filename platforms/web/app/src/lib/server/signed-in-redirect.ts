import { redirect } from "@sveltejs/kit";
import { getBetterAuthSessionCookie } from "$lib/core/auth-cookie";
import { isSessionEnded, signedOAuthQuery } from "$lib/modules/auth";
import { normalizeAuthRedirect } from "$lib/modules/auth/intent";
import { fetchApi } from "$lib/server/api-proxy";

type AuthPageEvent = {
  readonly url: URL;
  readonly request: Request;
  readonly cookies: { readonly get: (name: string) => string | undefined };
};

const FOUND = 302;

/**
 * Someone already signed in who opens the sign-in or sign-up page (the landing's "Sign in", a
 * bookmark) goes straight to the app. It runs in the pages' server load, so a client-side
 * navigation reaches it too. An OAuth authorization in progress and the "session ended" notice
 * keep the page, since both need it.
 */
export const redirectSignedInVisitor = async (event: AuthPageEvent): Promise<void> => {
  if (signedOAuthQuery(event.url) !== undefined) return;
  if (isSessionEnded(event.url.searchParams)) return;
  if (!getBetterAuthSessionCookie(event.cookies)) return;

  const validation = await fetchApi("/users/me", event.request);
  if (!validation?.ok) return;

  redirect(FOUND, normalizeAuthRedirect(event.url.searchParams.get("redirectTo")));
};
