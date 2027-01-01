import { Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import {
  CanReadLibrary,
  CanWriteLibrary,
  GameNightReadToolkit,
  GameNightReadToolkitLive,
  RoomReadToolkit,
  RoomReadToolkitLive,
  RoomWriteToolkit,
  RoomWriteToolkitLive,
  GameNightWriteToolkit,
  GameNightWriteToolkitLive,
  gameRulesResources,
  GamesToolkit,
  GamesToolkitLive,
  ImageToolkit,
  ImageToolkitLive,
  McpLinks,
  mcpLinksFor,
  PackReadToolkit,
  PackReadToolkitLive,
  QuestionCheckToolkit,
  QuestionCheckToolkitLive,
  PackWriteToolkit,
  PackWriteToolkitLive,
  PrepareGameNightPrompt,
} from "@partyround/server-mcp";
import { PublicUrls } from "../../runtime/public-urls";

export const MCP_PATH = "/mcp";

const SERVER_NAME = "PartyRound";
const SERVER_VERSION = "1.0.0";

const INSTRUCTIONS =
  "PartyRound runs party games (Who Am I, Quiz, Board) in the browser. With these tools you " +
  "prepare content for the user's account: start with list_games, save content packs per game, " +
  "and create a room with its games queued (create_room); a room plays any number of games one " +
  "after another with the same code, players and TV. Start them with start_next when the user " +
  "wants to play. Items can carry pictures: " +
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
  McpServer.toolkit(RoomReadToolkit).pipe(Layer.provide(RoomReadToolkitLive)),
  McpServer.toolkit(GameNightReadToolkit).pipe(Layer.provide(GameNightReadToolkitLive)),
  McpServer.toolkit(QuestionCheckToolkit).pipe(Layer.provide(QuestionCheckToolkitLive)),
).pipe(Layer.provide(CanReadLibrary.layer));

const WriteTools = Layer.mergeAll(
  McpServer.toolkit(PackWriteToolkit).pipe(Layer.provide(PackWriteToolkitLive)),
  McpServer.toolkit(RoomWriteToolkit).pipe(Layer.provide(RoomWriteToolkitLive)),
  McpServer.toolkit(GameNightWriteToolkit).pipe(Layer.provide(GameNightWriteToolkitLive)),
  McpServer.toolkit(ImageToolkit).pipe(Layer.provide(ImageToolkitLive)),
).pipe(Layer.provide(CanWriteLibrary.layer));

/** Each game's rules, as a markdown resource Claude can read before writing content. */
const GameRulesResources = gameRulesResources.reduce(
  (all, resource) => Layer.merge(all, resource),
  Layer.empty,
);

/** Links into the web app at its public origin. */
export const McpLinksLive = Layer.effect(McpLinks, PublicUrls.useSync(mcpLinksFor));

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
