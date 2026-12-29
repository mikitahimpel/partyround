import { Atom } from "effect/reactivity";
import { ApiClient } from "./api-client";
import { forViewer, keptQuery } from "./query-cache";

// Pairing or revoking refreshes the room's display list through this key.
export const DISPLAYS_KEY = "displays";

export const roomDisplaysAtom = Atom.family((code: string) =>
  ApiClient.query("displays", "list", { params: { code }, reactivityKeys: [DISPLAYS_KEY] }),
);

export const pairDisplayAtom = ApiClient.mutation("displays", "pair");
export const revokeDisplayAtom = ApiClient.mutation("displays", "revoke");

// Linking or unlinking a TV refreshes the account's list of TVs through this key.
export const LINKED_DISPLAYS_KEY = "linked-displays";

/** The TVs linked to the signed-in host's account. */
export const linkedDisplaysAtom = forViewer(
  ApiClient.query("displays", "linked", { reactivityKeys: [LINKED_DISPLAYS_KEY], ...keptQuery }),
);

export const confirmDisplayLinkAtom = ApiClient.mutation("displays", "confirmLink");
export const unlinkDisplayAtom = ApiClient.mutation("displays", "unlink");
