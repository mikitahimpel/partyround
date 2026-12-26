import type { RequestHandler } from "./$types";
import { fetchApi } from "$lib/server/api-proxy";

// OAuth discovery for MCP clients lives at the site root (RFC 8414, RFC 9728); the API Worker's
// better-auth provider serves it. Other well-known documents are not ours to proxy.
const OAUTH_DOCUMENTS = [
  "oauth-authorization-server",
  "oauth-protected-resource",
  "openid-configuration",
];
const OAUTH_DISCOVERY = new RegExp(`^(?:${OAUTH_DOCUMENTS.join("|")})(?:/|$)`);

const NOT_FOUND = 404;
const UNAVAILABLE = 503;

const handler: RequestHandler = async ({ request, platform, params }) => {
  if (!OAUTH_DISCOVERY.test(params.path)) return new Response(null, { status: NOT_FOUND });
  const response = await fetchApi(platform, `/.well-known/${params.path}`, request);
  return response ?? new Response(null, { status: UNAVAILABLE });
};

export const GET = handler;
export const HEAD = handler;
