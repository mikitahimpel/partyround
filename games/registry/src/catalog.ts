import type { GameModeId } from "@partyround/schema";
import { games } from "./games";

const isRegistered = (id: string): id is GameModeId => id in games;

/**
 * The games offered to players, in the order every list shows them: the create pages, menus,
 * the library, the public pages and MCP. Registering a game in `games` adds it here.
 */
export const gameIds: ReadonlyArray<GameModeId> = Object.keys(games).filter(isRegistered);

/** The public web page that explains each game. MCP links to it too. */
export const gamePages: { readonly [Id in GameModeId]: string } = {
  "who-am-i": "/who-am-i-game-online",
  quiz: "/quiz-game-with-friends",
  board: "/category-quiz-game",
};
