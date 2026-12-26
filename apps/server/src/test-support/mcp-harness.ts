import { Effect, Layer } from "effect";
import { McpServer, McpTest } from "effect/ai";
import { LIBRARY_READ_SCOPE, LIBRARY_WRITE_SCOPE } from "@partyround/protocol";
import {
  MCP_PROTOCOLS,
  McpLinks,
  McpPrincipal,
  type McpPrincipalShape,
  McpRegistrations,
} from "../lib/modules/mcp";
import { PublicUrls, publicUrlsFrom } from "../lib/runtime/public-urls";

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

const linksLive = McpLinks.layer.pipe(
  Layer.provide(Layer.succeed(PublicUrls, publicUrlsFrom(TEST_AUTH_URL))),
);

/** An in-memory MCP client for the PartyRound registrations, acting as `who`. */
export const mcpClientFor = (who: McpPrincipalShape, services = Layer.empty) =>
  McpTest.makeClient(
    McpRegistrations.pipe(
      Layer.provide(actingAs(who).layerGlobal),
      Layer.provide(linksLive),
      Layer.provide(services),
    ),
    { protocols: MCP_PROTOCOLS },
  );
