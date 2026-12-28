import { Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { GameRulesResources } from "./game-rules-resources";
import {
  GameNightReadToolkit,
  GameNightReadToolkitLive,
  GameNightWriteToolkit,
  GameNightWriteToolkitLive,
} from "./game-night-tools";
import { GamesToolkit, GamesToolkitLive } from "./games-tools";
import { ImageToolkit, ImageToolkitLive } from "./image-tools";
import { CanReadLibrary, CanWriteLibrary } from "./mcp-scopes";
import {
  PackReadToolkit,
  PackReadToolkitLive,
  PackWriteToolkit,
  PackWriteToolkitLive,
} from "./pack-tools";
import { PrepareGameNightPrompt } from "./prepare-game-night-prompt";

export const MCP_PATH = "/mcp";

const SERVER_NAME = "PartyRound";
const SERVER_VERSION = "1.0.0";

const INSTRUCTIONS =
  "PartyRound runs party games (Who Am I, Quiz, Signal) in the browser. With these tools you " +
  "prepare content for the user's account: start with list_games, save content packs per game, " +
  "assemble game nights, and start one when the user wants to play. Items can carry pictures: " +
  "upload_image stores one, or { generate: prompt } in a pack draws one. Every result carries a " +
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

const ReadTools = Layer.mergeAll(
  McpServer.toolkit(PackReadToolkit).pipe(Layer.provide(PackReadToolkitLive)),
  McpServer.toolkit(GameNightReadToolkit).pipe(Layer.provide(GameNightReadToolkitLive)),
).pipe(Layer.provide(CanReadLibrary.layer));

const WriteTools = Layer.mergeAll(
  McpServer.toolkit(PackWriteToolkit).pipe(Layer.provide(PackWriteToolkitLive)),
  McpServer.toolkit(GameNightWriteToolkit).pipe(Layer.provide(GameNightWriteToolkitLive)),
  McpServer.toolkit(ImageToolkit).pipe(Layer.provide(ImageToolkitLive)),
).pipe(Layer.provide(CanWriteLibrary.layer));

/** Everything the PartyRound MCP server offers: tools, rules resources and the prompt. */
export const McpRegistrations = Layer.mergeAll(
  GamesTools,
  ReadTools,
  WriteTools,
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
