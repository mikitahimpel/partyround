import { McpServer } from "effect/ai";
import { LIBRARY_READ_SCOPE, LIBRARY_WRITE_SCOPE, type McpScope } from "@partyround/protocol-auth";
import { McpPrincipal } from "./mcp-principal";

// A tool the token's scopes don't cover is left out of `tools/list` and answered as unknown, so
// a client that was granted read-only access never offers to write.
const grantedScope = (scope: McpScope) =>
  McpServer.visibility(() => McpPrincipal.useSync((principal) => principal.scopes.has(scope)));

export const CanReadLibrary = grantedScope(LIBRARY_READ_SCOPE);
export const CanWriteLibrary = grantedScope(LIBRARY_WRITE_SCOPE);
