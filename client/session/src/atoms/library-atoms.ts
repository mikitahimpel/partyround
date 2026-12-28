import { Atom } from "effect/reactivity";
import type { GameModeId } from "@partyround/schema";
import { ApiClient } from "./api-client";
import { ROOMS_KEY } from "./api-atoms";

export const PACKS_KEY = "packs";
export const NIGHTS_KEY = "game-nights";

export const gameGuidesAtom = ApiClient.query("library", "guides", {});

// `undefined` lists every game's packs.
export const packsAtom = Atom.family((gameId: GameModeId | undefined) =>
  ApiClient.query("library", "listPacks", {
    query: gameId === undefined ? {} : { gameId },
    reactivityKeys: [PACKS_KEY],
  }),
);

export const packAtom = Atom.family((id: string) =>
  ApiClient.query("library", "getPack", { params: { id }, reactivityKeys: [PACKS_KEY] }),
);

export const nightsAtom = ApiClient.query("library", "listNights", {
  reactivityKeys: [NIGHTS_KEY],
});

export const nightAtom = Atom.family((id: string) =>
  ApiClient.query("library", "getNight", { params: { id }, reactivityKeys: [NIGHTS_KEY] }),
);

export const createPackAtom = ApiClient.mutation("library", "createPack");
export const updatePackAtom = ApiClient.mutation("library", "updatePack");
export const deletePackAtom = ApiClient.mutation("library", "deletePack");
export const duplicatePackAtom = ApiClient.mutation("library", "duplicatePack");
export const generatePackAtom = ApiClient.mutation("library", "generatePack");
export const createNightAtom = ApiClient.mutation("library", "createNight");
export const updateNightAtom = ApiClient.mutation("library", "updateNight");
export const deleteNightAtom = ApiClient.mutation("library", "deleteNight");
export const startNightAtom = ApiClient.mutation("library", "startNight");
export const loadPackAtom = ApiClient.mutation("library", "loadPack");
export const nextGameAtom = ApiClient.mutation("library", "nextGame");

export const LIBRARY_KEYS = { packs: PACKS_KEY, nights: NIGHTS_KEY, rooms: ROOMS_KEY } as const;
