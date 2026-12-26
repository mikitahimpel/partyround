import { Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { GameRulesResources } from "./game-rules-resources";
import { GamesToolkit, GamesToolkitLive } from "./games-tools";
import { CanReadLibrary } from "./mcp-scopes";
import { PrepareGameNightPrompt } from "./prepare-game-night-prompt";

export const MCP_PATH = "/mcp";

const SERVER_NAME = "PartyRound";
const SERVER_VERSION = "1.0.0";

const INSTRUCTIONS =
  "PartyRound runs party games (Who Am I, Quiz, Signal) in the browser. With these tools you " +
  "prepare content for the user's account: start with list_games, save content packs per game, " +
  "assemble game nights, and start one when the user wants to play. Every result carries a " +
  "link to the item in the PartyRound web app; share it with the user.";

// The sessionless 2026-07-28 revision first; the sessionful ones keep older clients working.
// Sessions live in memory, which is why the endpoint runs in a per-user Durable Object.
export const MCP_PROTOCOLS = [
  McpProtocol.v2026_07_28,
  McpProtocol.v2025_11_25,
  McpProtocol.v2025_06_18,
  McpProtocol.v2025_03_26,
] as const;

const GamesTools = McpServer.toolkit(GamesToolkit).pipe(
  Layer.provide(CanReadLibrary.layer),
  Layer.provide(GamesToolkitLive),
);

/** Everything the PartyRound MCP server offers: tools, rules resources and the prompt. */
export const McpRegistrations = Layer.mergeAll(
  GamesTools,
  GameRulesResources,
  PrepareGameNightPrompt,
);

export const McpHttpLive = McpServer.layerHttp({
  name: SERVER_NAME,
  version: SERVER_VERSION,
  instructions: INSTRUCTIONS,
  path: MCP_PATH,
  protocols: MCP_PROTOCOLS,
  allowSessionTermination: true,
  registrations: McpRegistrations,
});
