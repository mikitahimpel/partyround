import type { GameModeId } from "@partyround/schema";
import { gameCatalog } from "$lib/modules/game-catalog";
import * as m from "$lib/paraglide/messages";

export interface CreateMode {
  readonly id: GameModeId;
  readonly title: string;
  readonly description: string;
}

const DESCRIPTIONS: { readonly [Id in GameModeId]: () => string } = {
  "who-am-i": m.room_create_form_mode_whoami_description,
  quiz: m.room_create_form_mode_quiz_description,
  board: m.room_create_form_mode_board_description,
};

/** The games a new room can start with, as the create page's tiles show them. */
export const createModes = (): ReadonlyArray<CreateMode> =>
  gameCatalog.map((game) => ({
    id: game.id,
    title: game.name(),
    description: DESCRIPTIONS[game.id](),
  }));
