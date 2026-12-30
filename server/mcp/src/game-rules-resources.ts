import { Effect } from "effect";
import { McpServer } from "effect/ai";
import { gameIds, rulebooks } from "@partyround/games";
import type { GameModeId } from "@partyround/schema";
import { gameRulesUri } from "./mcp-links";

const MARKDOWN = "text/markdown";

const rulesResource = (id: GameModeId) =>
  McpServer.resource({
    uri: gameRulesUri(id),
    name: `${rulebooks[id].title} rules`,
    description: rulebooks[id].summary,
    mimeType: MARKDOWN,
    content: Effect.succeed(rulebooks[id].rules),
  });

/** Each game's rules, as a markdown resource Claude can read before writing content. */
export const gameRulesResources = gameIds.map(rulesResource);
