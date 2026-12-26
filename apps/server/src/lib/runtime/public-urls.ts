import { Context, Layer, Option } from "effect";
import { AuthConfig } from "./config";

// `pnpm dev:vite` serves the web app here and proxies `/api/*` to the local API Worker, the same
// shape as production, where the web Worker forwards `/api/*` to the API Worker.
const LOCAL_AUTH_URL = "http://localhost:5173/api/auth";
const AUTH_SUFFIX = /\/auth\/?$/;
// Browsers reach the API Worker through the web app's `/api` proxy; `BETTER_AUTH_URL` may name
// just the site's origin.
const PUBLIC_AUTH_PATH = "/api/auth";
const MCP_PATH = "/mcp";
const LOGIN_PATH = "/login";
const CONSENT_PATH = "/oauth/consent";
const RESOURCE_METADATA_PATH = "/.well-known/oauth-protected-resource";

export interface PublicUrlsShape {
  /** better-auth's public base URL and the OAuth issuer, e.g. `https://partyround.app/api/auth`. */
  readonly auth: string;
  /** The path of `auth`, which better-auth routes on, e.g. `/api/auth`. */
  readonly authPath: string;
  /** The public base of the API Worker, e.g. `https://partyround.app/api`. */
  readonly api: string;
  /** The web app's origin, e.g. `https://partyround.app`. */
  readonly web: string;
  /** The MCP endpoint, also the OAuth protected-resource identifier. */
  readonly mcpResource: string;
  /** RFC 9728 metadata of the MCP resource, at the path inserted after `/.well-known/...`. */
  readonly mcpResourceMetadata: string;
  readonly loginPage: string;
  readonly consentPage: string;
}

const trimSlash = (value: string) => value.replace(/\/+$/, "");

const publicAuthUrl = (configured: string) => {
  const url = new URL(configured);
  return url.pathname === "/" ? `${url.origin}${PUBLIC_AUTH_PATH}` : trimSlash(configured);
};

export const publicUrlsFrom = (authUrl: string): PublicUrlsShape => {
  const auth = publicAuthUrl(authUrl);
  const api = auth.replace(AUTH_SUFFIX, "");
  const web = new URL(auth).origin;
  const mcpResource = `${api}${MCP_PATH}`;
  return {
    auth,
    authPath: new URL(auth).pathname,
    api,
    web,
    mcpResource,
    mcpResourceMetadata: `${web}${RESOURCE_METADATA_PATH}${new URL(mcpResource).pathname}`,
    loginPage: `${web}${LOGIN_PATH}`,
    consentPage: `${web}${CONSENT_PATH}`,
  };
};

export class PublicUrls extends Context.Service<PublicUrls, PublicUrlsShape>()("PublicUrls") {
  static readonly layer = Layer.effect(
    PublicUrls,
    AuthConfig.useSync((config) =>
      publicUrlsFrom(Option.getOrElse(config.baseUrl, () => LOCAL_AUTH_URL)),
    ),
  );
}
