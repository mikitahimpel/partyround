import { Atom } from "effect/reactivity";
import { ApiClient } from "./api-client";

// Pairing or revoking refreshes the room's display list through this key.
export const DISPLAYS_KEY = "displays";

export const roomDisplaysAtom = Atom.family((code: string) =>
  ApiClient.query("displays", "list", { params: { code }, reactivityKeys: [DISPLAYS_KEY] }),
);

export const pairDisplayAtom = ApiClient.mutation("displays", "pair");
export const revokeDisplayAtom = ApiClient.mutation("displays", "revoke");
