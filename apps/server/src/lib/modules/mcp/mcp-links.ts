import { Context, Layer } from "effect";
import type { GameModeId } from "@partyround/schema";
import { PublicUrls } from "../../runtime/public-urls";

// The public page that explains each game in the web app.
const GAME_PAGES: { readonly [Id in GameModeId]: string } = {
  "who-am-i": "/who-am-i-game-online",
  quiz: "/quiz-game-with-friends",
  signal: "/signal-word-game",
};

const DASHBOARD_PATH = "/app/dashboard";

/** Links into the web app, so every MCP result can point the user at what it touched. */
export interface McpLinksShape {
  readonly game: (gameId: GameModeId) => string;
  readonly dashboard: () => string;
}

export class McpLinks extends Context.Service<McpLinks, McpLinksShape>()("McpLinks") {
  static readonly layer = Layer.effect(
    McpLinks,
    PublicUrls.useSync(({ web }) => ({
      game: (gameId) => `${web}${GAME_PAGES[gameId]}`,
      dashboard: () => `${web}${DASHBOARD_PATH}`,
    })),
  );
}

export const gameRulesUri = (gameId: GameModeId) => `partyround://games/${gameId}/rules`;
