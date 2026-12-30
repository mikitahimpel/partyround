import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { contents, gameIds, games, rulebooks } from "@partyround/games";
import { GameModeId } from "@partyround/schema";
import { gameRulesUri, McpLinks } from "./mcp-links";

const PlayerRange = Schema.Struct({
  min: Schema.Int,
  max: Schema.Int,
  host: Schema.Literals(["plays", "presents"]).annotate({
    description:
      "plays: the host is one of the players; presents: the host leads and judges, " +
      "on top of min–max players",
  }),
});

export const GameInfo = Schema.Struct({
  id: GameModeId,
  title: Schema.String,
  summary: Schema.String,
  players: PlayerRange,
  rules: Schema.String.annotate({ description: "The rules as markdown" }),
  authoringGuide: Schema.String.annotate({
    description: "How to write a good pack for this game, with every limit",
  }),
  contentSchema: Schema.Unknown.annotate({
    description: "JSON Schema of a pack's content for this game",
  }),
  rulesResource: Schema.String.annotate({ description: "MCP resource URI of the rules" }),
  link: Schema.String.annotate({ description: "The game's page in the PartyRound web app" }),
});
export type GameInfo = typeof GameInfo.Type;

export const ListGames = Tool.make("list_games", {
  description:
    "Lists every PartyRound game with its id, player counts, a rules summary, the full rules, " +
    "how to write a pack for it and the JSON Schema of a pack's content. Call it first: every " +
    "pack and game-night round names a game by its id.",
  success: Schema.Struct({ games: Schema.Array(GameInfo) }),
})
  .annotate(Tool.Title, "List games")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const GamesToolkit = Toolkit.make(ListGames);

const GAME_IDS = gameIds;

// Referenced definitions travel with the schema, as in a tool's own input schema.
const jsonSchemaOf = (schema: Schema.Top) => {
  const document = Schema.toJsonSchemaDocument(schema);
  return Object.keys(document.definitions).length === 0
    ? document.schema
    : { ...document.schema, $defs: document.definitions };
};

const contentSchemas = Object.fromEntries(
  GAME_IDS.map((id) => [id, jsonSchemaOf(contents[id].content)]),
);

export const GamesToolkitLive = GamesToolkit.toLayer(
  Effect.gen(function* () {
    const links = yield* McpLinks;

    const gameInfo = (id: GameModeId): GameInfo => {
      const rulebook = rulebooks[id];
      return {
        id,
        title: rulebook.title,
        summary: rulebook.summary,
        players: { ...rulebook.players, host: games[id].host },
        rules: rulebook.rules,
        authoringGuide: contents[id].authoringGuide,
        contentSchema: contentSchemas[id],
        rulesResource: gameRulesUri(id),
        link: links.game(id),
      };
    };

    return GamesToolkit.of({
      list_games: () => Effect.succeed({ games: GAME_IDS.map(gameInfo) }),
    });
  }),
);
