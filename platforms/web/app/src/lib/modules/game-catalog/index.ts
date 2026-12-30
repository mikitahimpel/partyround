import { gameIds, gamePages } from "@partyround/games";
import type { GameModeId } from "@partyround/schema";
import { boardName } from "$lib/modules/game/board/name";
import * as m from "$lib/paraglide/messages";

/**
 * The games the web app offers, in the registry's order. Every page or menu that lists games
 * maps over `gameCatalog`, so a game registered in `games/registry` shows up everywhere and a
 * retired one disappears everywhere. A list keeps its own per-game copy in a table keyed by
 * `GameModeId`, which the compiler checks is complete.
 */
export interface GameEntry {
  readonly id: GameModeId;
  /** The game's name on its own: "Quiz", «Табло». */
  readonly name: () => string;
  /** Its public page. */
  readonly page: string;
}

const NAMES: { readonly [Id in GameModeId]: () => string } = {
  "who-am-i": m.room_layout_mode_whoami,
  quiz: m.room_layout_mode_quiz,
  board: boardName,
};

export const gameCatalog: ReadonlyArray<GameEntry> = gameIds.map((id) => ({
  id,
  name: NAMES[id],
  page: gamePages[id],
}));

export const gameName = (id: GameModeId): string => NAMES[id]();

/** The offered game a URL parameter names, if any. */
export const offeredGame = (value: string | null | undefined): GameModeId | undefined =>
  gameIds.find((id) => id === value);
