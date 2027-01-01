import type { GameModeId } from "@partyround/schema";
import { ApiClient } from "./api-client";
import { ROOMS_KEY } from "./api-atoms";
import { forViewer, keptFamily, keptQuery } from "./query-cache";

export const PACKS_KEY = "packs";
export const NIGHTS_KEY = "game-nights";

export const gameGuidesAtom = forViewer(ApiClient.query("library", "guides", keptQuery));

// `undefined` lists every game's packs.
export const packsAtom = keptFamily((gameId: GameModeId | undefined) =>
  forViewer(
    ApiClient.query("library", "listPacks", {
      query: gameId === undefined ? {} : { gameId },
      reactivityKeys: [PACKS_KEY],
      ...keptQuery,
    }),
  ),
);

export const packAtom = keptFamily((id: string) =>
  forViewer(
    ApiClient.query("library", "getPack", {
      params: { id },
      reactivityKeys: [PACKS_KEY],
      ...keptQuery,
    }),
  ),
);

export const nightsAtom = forViewer(
  ApiClient.query("library", "listNights", { reactivityKeys: [NIGHTS_KEY], ...keptQuery }),
);

export const nightAtom = keptFamily((id: string) =>
  forViewer(
    ApiClient.query("library", "getNight", {
      params: { id },
      reactivityKeys: [NIGHTS_KEY],
      ...keptQuery,
    }),
  ),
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
// The room's next game: any mode and pack, the table still seated.
export const startSessionAtom = ApiClient.mutation("library", "startSession");
export const nextGameAtom = ApiClient.mutation("library", "nextGame");
// The room's queue: the games it plays next, in order.
export const queueGameAtom = ApiClient.mutation("library", "queueGame");
export const reorderQueueAtom = ApiClient.mutation("library", "reorderQueue");
export const removeQueuedAtom = ApiClient.mutation("library", "removeQueued");
export const startNextAtom = ApiClient.mutation("library", "startNext");
export const previousGameAtom = ApiClient.mutation("library", "previousGame");

export const LIBRARY_KEYS = { packs: PACKS_KEY, nights: NIGHTS_KEY, rooms: ROOMS_KEY } as const;
