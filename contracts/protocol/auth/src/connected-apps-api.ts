import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import { ApiErrors, STRICT_PARSE_OPTIONS, strictPayload } from "@partyround/protocol-http";
import { Authentication } from "./session";

export const LIBRARY_READ_SCOPE = "library:read";
export const LIBRARY_WRITE_SCOPE = "library:write";
export const OFFLINE_ACCESS_SCOPE = "offline_access";

/** The OAuth scopes an MCP client can ask for. */
export const McpScope = Schema.Literals([
  LIBRARY_READ_SCOPE,
  LIBRARY_WRITE_SCOPE,
  OFFLINE_ACCESS_SCOPE,
]);
export type McpScope = typeof McpScope.Type;

export const MCP_SCOPES: ReadonlyArray<McpScope> = McpScope.literals;

/** An OAuth client (Claude, an MCP client) the user granted access to their account. */
export const ConnectedApp = Schema.Struct({
  clientId: Schema.String,
  name: Schema.String,
  uri: Schema.NullOr(Schema.String),
  icon: Schema.NullOr(Schema.String),
  scopes: Schema.Array(Schema.String),
  connectedAt: Schema.Number,
  // The last MCP request the app made; null until its first one.
  lastUsedAt: Schema.NullOr(Schema.Number),
});
export type ConnectedApp = typeof ConnectedApp.Type;

export const ConnectedAppParams = { clientId: Schema.String.check(Schema.isNonEmpty()) };

export const ConnectedAppsApi = HttpApiGroup.make("connectedApps")
  .add(
    HttpApiEndpoint.get("list", "/connected-apps", {
      success: Schema.Array(ConnectedApp),
      error: ApiErrors,
    }),
    HttpApiEndpoint.delete("revoke", "/connected-apps/:clientId", {
      params: ConnectedAppParams,
      success: HttpApiSchema.NoContent,
      error: ApiErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  )
  .middleware(Authentication);
