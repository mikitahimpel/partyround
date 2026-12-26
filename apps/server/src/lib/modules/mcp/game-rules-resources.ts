import { Effect, Layer } from "effect";
import { McpServer } from "effect/ai";
import { rulebooks } from "@partyround/games";
import { GameModeId } from "@partyround/schema";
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
export const GameRulesResources = GameModeId.literals
  .map(rulesResource)
  .reduce((all, resource) => Layer.merge(all, resource), Layer.empty);
