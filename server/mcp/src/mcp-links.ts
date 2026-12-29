import { Context } from "effect";
import type { GameModeId } from "@partyround/schema";
import { imagePath } from "@partyround/protocol-images";

// The public page that explains each game in the web app.
const GAME_PAGES: { readonly [Id in GameModeId]: string } = {
  "who-am-i": "/who-am-i-game-online",
  quiz: "/quiz-game-with-friends",
  signal: "/signal-word-game",
  board: "/category-quiz-game",
};

const DASHBOARD_PATH = "/app/dashboard";
const LIBRARY_PATH = "/app/library";
const NIGHTS_PATH = "/app/nights";
const HOST_ROOM_PATH = "/app/room";
const JOIN_PATH = "/join";
// A TV opens this page, shows a pairing code, and the host pairs it with the room.
const DISPLAY_PATH = "/display";

/** Links into the web app, so every MCP result can point the user at what it touched. */
export interface McpLinksShape {
  readonly game: (gameId: GameModeId) => string;
  readonly dashboard: () => string;
  readonly library: () => string;
  readonly pack: (packId: string) => string;
  readonly nights: () => string;
  readonly night: (nightId: string) => string;
  readonly hostRoom: (code: string) => string;
  readonly joinRoom: (code: string) => string;
  readonly display: () => string;
  /** The picture's bytes, served by the API. */
  readonly image: (imageId: string) => string;
}

/** Where the web app and the API are reached from outside. */
export interface PublicOrigins {
  readonly web: string;
  readonly api: string;
}

export const mcpLinksFor = ({ web, api }: PublicOrigins): McpLinksShape => ({
  game: (gameId) => `${web}${GAME_PAGES[gameId]}`,
  dashboard: () => `${web}${DASHBOARD_PATH}`,
  library: () => `${web}${LIBRARY_PATH}`,
  pack: (packId) => `${web}${LIBRARY_PATH}/${encodeURIComponent(packId)}`,
  nights: () => `${web}${NIGHTS_PATH}`,
  night: (nightId) => `${web}${NIGHTS_PATH}/${encodeURIComponent(nightId)}`,
  hostRoom: (code) => `${web}${HOST_ROOM_PATH}/${code}`,
  joinRoom: (code) => `${web}${JOIN_PATH}/${code}`,
  display: () => `${web}${DISPLAY_PATH}`,
  image: (imageId) => `${api}${imagePath(imageId)}`,
});

export class McpLinks extends Context.Service<McpLinks, McpLinksShape>()("McpLinks") {}

export const gameRulesUri = (gameId: GameModeId) => `partyround://games/${gameId}/rules`;
