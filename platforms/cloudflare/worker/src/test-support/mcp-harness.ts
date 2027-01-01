import { Effect, Layer, Option } from "effect";
import { McpServer, McpTest } from "effect/ai";
import { LIBRARY_READ_SCOPE, LIBRARY_WRITE_SCOPE } from "@partyround/protocol-auth";
import { type GameNight, type Pack } from "@partyround/protocol-library";
import { MCP_PROTOCOLS, McpLinksLive, McpRegistrations } from "../lib/platform/mcp/mcp-server";
import { McpPrincipal, type McpPrincipalShape, McpQuota } from "@partyround/server-mcp";
import { PublicUrls, publicUrlsFrom } from "../lib/runtime/public-urls";
import { fakeAiGateway, fakeAiQuota, fakeRoomGateway, fakeRoomService } from "./fakes";
import { lobbyRoom } from "./fixtures";
import { QuestionIndexLive } from "@partyround/server-ai";
import { memoryDatabase } from "@partyround/server-db/testing";
import { imageServices } from "@partyround/server-images/testing";
import { libraryServices } from "@partyround/server-library/testing";

export const TEST_AUTH_URL = "https://partyround.test/api/auth";
export const TEST_WEB = new URL(TEST_AUTH_URL).origin;

export const principal = (
  userId: string,
  scopes: ReadonlyArray<string> = [LIBRARY_READ_SCOPE, LIBRARY_WRITE_SCOPE],
): McpPrincipalShape => ({ userId, clientId: "claude", scopes: new Set(scopes) });

// On HTTP the Durable Object provides the principal per request; in memory a middleware does.
const actingAs = (who: McpPrincipalShape) =>
  McpServer.middleware<{ provides: McpPrincipal }>()((effect) =>
    Effect.provideService(effect, McpPrincipal, who),
  );

const linksLive = McpLinksLive.pipe(
  Layer.provide(Layer.succeed(PublicUrls, publicUrlsFrom(TEST_AUTH_URL))),
);

// The fake room service hands every new room this code.
export const STARTED_ROOM_CODE = "NEW123";

/** The real library services and question index over in-memory stores, with fake rooms. */
export const mcpLibrary = (
  packs: ReadonlyArray<Pack> = [],
  nights: ReadonlyArray<GameNight> = [],
  images = imageServices(),
) =>
  libraryServices(packs, nights, QuestionIndexLive.pipe(Layer.provide(memoryDatabase()))).pipe(
    Layer.provideMerge(images),
    Layer.provideMerge(fakeRoomService([lobbyRoom, { ...lobbyRoom, code: STARTED_ROOM_CODE }])),
    Layer.provide(fakeRoomGateway()),
    // The pack generator is built with the library, though no MCP tool asks it.
    Layer.provide(fakeAiGateway(Option.none())),
    Layer.provide(fakeAiQuota()),
  );

/** An in-memory MCP client for the PartyRound registrations, acting as `who`. */
export const mcpClientFor = (who: McpPrincipalShape, library = mcpLibrary()) =>
  McpTest.makeClient(
    McpRegistrations.pipe(
      Layer.provide(actingAs(who).layerGlobal),
      Layer.provide(linksLive),
      Layer.provide(McpQuota.layer),
      Layer.provide(library),
    ),
    { protocols: MCP_PROTOCOLS },
  );
