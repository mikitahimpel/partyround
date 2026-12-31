import type { GameModeId } from "@partyround/schema";
import { gameCatalog, gameName } from "$lib/modules/game-catalog";
import { boardPlayers } from "$lib/modules/game/board/name";
import * as m from "$lib/paraglide/messages";
import type { PropName } from "$lib/components/prop";
import type { GamePageEntry } from "./landing-schema";

/** A game as the landing pages show it: a mode card and an entry in the home page's JSON-LD. */
export interface LandingGame {
  readonly id: GameModeId;
  readonly href: string;
  readonly title: string;
  readonly body: string;
  readonly players: string;
  readonly duration: string;
  readonly prop: PropName;
  /** Name and description for search engines. */
  readonly listing: GamePageEntry;
}

type LandingCopy = Omit<LandingGame, "id" | "href" | "listing"> & {
  readonly listing: Omit<GamePageEntry, "path">;
};

const COPY: { readonly [Id in GameModeId]: () => LandingCopy } = {
  "who-am-i": () => ({
    title: m.landing_home_modes_whoami_title(),
    body: m.landing_home_modes_whoami_body(),
    players: m.landing_home_modes_whoami_players(),
    duration: m.landing_home_modes_whoami_duration(),
    prop: "who-am-i-stage-cutout",
    listing: {
      name: m.landing_home_game_whoami_name(),
      description: m.landing_home_game_whoami_description(),
    },
  }),
  quiz: () => ({
    title: m.landing_home_modes_quiz_title(),
    body: m.landing_home_modes_quiz_body(),
    players: m.landing_home_modes_quiz_players(),
    duration: m.landing_home_modes_quiz_duration(),
    prop: "quiz-podium-stage-cutout",
    listing: {
      name: m.landing_home_game_quiz_name(),
      description: m.landing_home_game_quiz_description(),
    },
  }),
  board: () => ({
    title: gameName("board"),
    body: m.landing_home_modes_board_body(),
    players: m.landing_home_modes_board_players(boardPlayers),
    duration: m.landing_home_modes_board_duration(),
    prop: "board-stage",
    listing: {
      name: gameName("board"),
      description: m.landing_home_game_board_description(),
    },
  }),
};

/** Every offered game, in the catalog's order, in the current language. */
export const landingGames = (): ReadonlyArray<LandingGame> =>
  gameCatalog.map((game) => {
    const copy = COPY[game.id]();
    return {
      ...copy,
      id: game.id,
      href: game.page,
      listing: { ...copy.listing, path: game.page },
    };
  });

/** The games section's anchor, for a link that jumps to it on the same page. */
export const GAMES_SECTION_ID = "games";
