import { goto } from "$app/navigation";
import type { getAtomRegistry } from "@partyround/atom-svelte";
import { AuthOutcome, saveCredentials } from "$lib/core";

type Registry = ReturnType<typeof getAtomRegistry>;

// better-auth signs the authorization request it hands to the login and consent pages.
const SIGNATURE_PARAM = "sig";

/** The signed OAuth query of an authorization in progress, as better-auth expects it back. */
export const signedOAuthQuery = (url: { readonly search: string }): string | undefined =>
  new URLSearchParams(url.search).has(SIGNATURE_PARAM) ? url.search.slice(1) : undefined;

/** A link to another auth page that keeps the authorization in progress. */
export const authPageWithQuery = (pathname: string, oauthQuery: string) =>
  `${pathname}?${oauthQuery}`;

/**
 * Finishes a sign-in or sign-up: back into the OAuth authorization (a full navigation, since
 * the next stop is the consent page or the client's redirect URI), or into the app.
 */
export const finishAuth = (outcome: AuthOutcome, registry: Registry, next: string) =>
  AuthOutcome.$match(outcome, {
    ContinueAuthorization: ({ credentials, url }) => {
      saveCredentials(credentials, registry);
      window.location.assign(url);
      return Promise.resolve();
    },
    SignedIn: ({ credentials }) => {
      saveCredentials(credentials, registry);
      return goto(next);
    },
  });
