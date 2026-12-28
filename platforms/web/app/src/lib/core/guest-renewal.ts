import { Exit } from "effect";
import { defaultAtomRegistry } from "@partyround/atom-svelte";
import type { GuestSession } from "@partyround/protocol-auth";
import { forgetGuest, saveCredentials } from "./credentials";
import { isUnauthorized } from "./guest";

/**
 * What became of a guest's session when they opened a room: `renewed` with a fresh token,
 * `refused` because the server no longer accepts it (the guest must rejoin by name), or `kept`
 * when the renewal failed for another reason and the current token is still worth trying.
 */
export type GuestRenewal = "renewed" | "refused" | "kept";

/**
 * Renews the guest token so it lasts the evening: every room visit slides its expiry forward by
 * the full lifetime, keeping the same guest id and so the same seat.
 */
export const renewGuestSession = async (
  renew: () => Promise<Exit.Exit<GuestSession, unknown>>,
  registry = defaultAtomRegistry(),
): Promise<GuestRenewal> => {
  const exit = await renew();
  if (Exit.isSuccess(exit)) {
    saveCredentials(exit.value, registry);
    return "renewed";
  }
  if (isUnauthorized(exit.cause)) {
    forgetGuest(registry);
    return "refused";
  }
  return "kept";
};
