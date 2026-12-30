import { Exit, Option } from "effect";
import { defaultAtomRegistry } from "@partyround/atom-svelte";
import type { Credentials } from "@partyround/client-session";
import { currentCredentials, saveCredentials } from "./credentials";
import { isGuest } from "./guest";

/**
 * The account this browser is signed in to, if any. The app keeps its credentials in storage,
 * but better-auth's session cookie outlives them: a host who joined someone's room as a guest
 * before this check existed, or whose storage was cleared, is still signed in. Finding the
 * cookie's session puts the account back in storage, in place of a guest token.
 */
export const signedInAccount = async (
  readSession: () => Promise<Exit.Exit<Credentials, unknown>>,
  registry = defaultAtomRegistry(),
): Promise<Option.Option<Credentials>> => {
  const stored = currentCredentials(registry);
  if (Option.isSome(stored) && !isGuest(stored)) return stored;
  const exit = await readSession();
  if (Exit.isFailure(exit)) return Option.none();
  saveCredentials(exit.value, registry);
  return Option.some(exit.value);
};
