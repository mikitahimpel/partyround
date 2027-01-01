import { Context, Effect, Layer, Option, Schema } from "effect";
import { AuthAdapter } from "../auth/auth-adapter";
import { ConnectedAppsService } from "@partyround/server-auth";
import { PublicUrls } from "../../runtime/public-urls";
import { McpQuota } from "@partyround/server-mcp";
import { principalFromClaims, type McpPrincipalShape } from "@partyround/server-mcp";

export type McpRequestServer = (
  request: Request,
  principal: McpPrincipalShape,
) => Promise<Response>;

class McpAccessDenied extends Schema.TaggedError<McpAccessDenied>()("McpAccessDenied", {
  message: Schema.String,
}) {}

const UNAUTHORIZED = 401;
const RATE_LIMITED = 429;
// JSON-RPC's implementation-defined server error range, as better-auth's own challenges use.
const SERVER_ERROR_CODE = -32000;

const jsonRpcError = (status: number, message: string, headers: Record<string, string>) =>
  Response.json(
    { jsonrpc: "2.0", error: { code: SERVER_ERROR_CODE, message }, id: null },
    { status, headers },
  );

const quote = (value: string) => `"${value.replaceAll('"', "'")}"`;

/**
 * Admits an MCP request: a valid access token for the MCP resource (better-auth), a grant the
 * user has not revoked in "Connected apps", and room in the user's quota. An admitted request
 * marks its app as used, for "Connected apps".
 */
export class McpGate extends Context.Service<McpGate>()("McpGate", {
  make: Effect.gen(function* () {
    const auth = yield* AuthAdapter;
    const apps = yield* ConnectedAppsService;
    const quota = yield* McpQuota;
    const urls = yield* PublicUrls;

    const denied = (message: string) =>
      jsonRpcError(UNAUTHORIZED, message, {
        "WWW-Authenticate": [
          `Bearer error="invalid_token"`,
          `error_description=${quote(message)}`,
          `resource_metadata=${quote(urls.mcpResourceMetadata)}`,
        ].join(", "),
      });

    const admit = Effect.fn("McpGate.admit")(function* (claims: unknown) {
      const principal = principalFromClaims(claims);
      if (Option.isNone(principal)) {
        return yield* new McpAccessDenied({ message: "The access token names no user" });
      }
      const { userId, clientId } = principal.value;
      const connected = yield* apps.isConnected(userId, clientId);
      if (!connected) {
        return yield* new McpAccessDenied({ message: "Access to PartyRound was revoked" });
      }
      yield* quota.consume("requests");
      yield* apps.recordUse(userId, clientId);
      return principal.value;
    });

    const respond = (claims: unknown, request: Request, server: McpRequestServer) =>
      admit(claims).pipe(
        Effect.flatMap((principal) => Effect.promise(() => server(request, principal))),
        Effect.catchTags({
          McpAccessDenied: (error) => Effect.succeed(denied(error.message)),
          McpRateLimited: (error) =>
            Effect.succeed(
              jsonRpcError(RATE_LIMITED, "Too many PartyRound requests, try again later", {
                "Retry-After": String(error.retryAfterSeconds),
              }),
            ),
        }),
        Effect.orDie,
      );

    const serve = Effect.fn("McpGate.serve")(function* (
      request: Request,
      server: McpRequestServer,
    ) {
      const context = yield* Effect.context<never>();
      const guarded = auth.guardMcpRequest((verified, claims) =>
        Effect.runPromiseWith(context)(respond(claims, verified, server)),
      );
      return yield* Effect.promise(() => guarded(request));
    });

    return { serve };
  }),
}) {
  static readonly layer = Layer.effect(McpGate, McpGate.make);
}
