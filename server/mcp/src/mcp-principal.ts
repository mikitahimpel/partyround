import { Context, Option, Schema } from "effect";

/** The PartyRound user an MCP request acts for, and the OAuth client acting for them. */
export interface McpPrincipalShape {
  readonly userId: string;
  readonly clientId: string;
  readonly scopes: ReadonlySet<string>;
}

export class McpPrincipal extends Context.Service<McpPrincipal, McpPrincipalShape>()(
  "McpPrincipal",
) {}

const NonEmpty = Schema.String.check(Schema.isNonEmpty());

// `sub` is the user, `azp` the OAuth client the token was issued to, `scope` a space-separated
// list (RFC 9068).
const AccessTokenClaims = Schema.Struct({
  sub: NonEmpty,
  azp: NonEmpty,
  scope: Schema.optional(Schema.String),
});

const decodeClaims = Schema.decodeUnknownOption(AccessTokenClaims);

const scopeSet = (scope: string | undefined): ReadonlySet<string> =>
  new Set((scope ?? "").split(" ").filter((name) => name.length > 0));

export const principalFromClaims = (claims: unknown): Option.Option<McpPrincipalShape> =>
  Option.map(decodeClaims(claims), (decoded) => ({
    userId: decoded.sub,
    clientId: decoded.azp,
    scopes: scopeSet(decoded.scope),
  }));
