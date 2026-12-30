import type { GameModeId } from "@partyround/schema";
import { gameCatalog, gameName } from "$lib/modules/game-catalog";
import * as m from "$lib/paraglide/messages";

export interface PublicLink {
  readonly id: GameModeId;
  readonly href: string;
  readonly label: string;
}

// How the public header and footer name each game's page.
const LABELS: { readonly [Id in GameModeId]: () => string } = {
  "who-am-i": m.public_footer_who_am_i,
  quiz: m.public_footer_quiz,
  board: () => gameName("board"),
};

/** A link to each game's public page, in the catalog's order. */
export const publicGameLinks = (): ReadonlyArray<PublicLink> =>
  gameCatalog.map((game) => ({ id: game.id, href: game.page, label: LABELS[game.id]() }));
