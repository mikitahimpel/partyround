import type { GameModeId } from "@partyround/schema";
import { gameCatalog } from "$lib/modules/game-catalog";
import { boardPlayers } from "$lib/modules/game/board/name";
import * as m from "$lib/paraglide/messages";

export interface QuickCreateMode {
  readonly value: GameModeId;
  readonly label: string;
  /** Players and length, under the control. */
  readonly meta: string;
}

const META: { readonly [Id in GameModeId]: () => string } = {
  "who-am-i": m.dashboard_quick_mode_whoami_meta,
  quiz: m.dashboard_quick_mode_quiz_meta,
  board: () => m.dashboard_quick_mode_board_meta(boardPlayers),
};

/** The games the dashboard's quick create offers, in the current language. */
export const quickCreateModes = (): ReadonlyArray<QuickCreateMode> =>
  gameCatalog.map((game) => ({ value: game.id, label: game.name(), meta: META[game.id]() }));
