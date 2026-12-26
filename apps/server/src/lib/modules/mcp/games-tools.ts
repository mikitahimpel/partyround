import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { rulebooks } from "@partyround/games";
import { GameModeId } from "@partyround/schema";
import { gameRulesUri, McpLinks } from "./mcp-links";

const PlayerRange = Schema.Struct({ min: Schema.Int, max: Schema.Int });

export const GameInfo = Schema.Struct({
  id: GameModeId,
  title: Schema.String,
  summary: Schema.String,
  players: PlayerRange,
  rules: Schema.String.annotate({ description: "The rules as markdown" }),
  rulesResource: Schema.String.annotate({ description: "MCP resource URI of the rules" }),
  link: Schema.String.annotate({ description: "The game's page in the PartyRound web app" }),
});
export type GameInfo = typeof GameInfo.Type;

export const ListGames = Tool.make("list_games", {
  description:
    "Lists every PartyRound game with its id, player counts, a rules summary and the full " +
    "rules. Call it first: every pack and game-night round names a game by its id.",
  success: Schema.Struct({ games: Schema.Array(GameInfo) }),
})
  .annotate(Tool.Title, "List games")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const GamesToolkit = Toolkit.make(ListGames);

const GAME_IDS = GameModeId.literals;

export const GamesToolkitLive = GamesToolkit.toLayer(
  Effect.gen(function* () {
    const links = yield* McpLinks;

    const gameInfo = (id: GameModeId): GameInfo => {
      const rulebook = rulebooks[id];
      return {
        id,
        title: rulebook.title,
        summary: rulebook.summary,
        players: rulebook.players,
        rules: rulebook.rules,
        rulesResource: gameRulesUri(id),
        link: links.game(id),
      };
    };

    return GamesToolkit.of({
      list_games: () => Effect.succeed({ games: GAME_IDS.map(gameInfo) }),
    });
  }),
);
