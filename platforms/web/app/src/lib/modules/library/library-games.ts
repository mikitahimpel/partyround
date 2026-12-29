import type { GameModeId } from "@partyround/schema";
import { gameCatalog } from "$lib/modules/game-catalog";
import * as m from "$lib/paraglide/messages";

/** The filter value that shows every game's packs. */
export const ALL_GAMES = "all";

export interface LibraryFilterOption {
  readonly value: GameModeId | typeof ALL_GAMES;
  readonly label: string;
}

/** The library's filter: every game, then each offered game. */
export const libraryFilterOptions = (): ReadonlyArray<LibraryFilterOption> => [
  { value: ALL_GAMES, label: m.library_filter_all() },
  ...gameCatalog.map((game) => ({ value: game.id, label: game.name() })),
];

export interface LibraryStarter {
  readonly id: GameModeId;
  readonly label: string;
  readonly href: string;
}

/** One "new pack" entry per offered game: the empty library and the new-pack chooser. */
export const libraryStarters = (): ReadonlyArray<LibraryStarter> =>
  gameCatalog.map((game) => ({
    id: game.id,
    label: game.name(),
    href: `/app/library/new?game=${game.id}`,
  }));
