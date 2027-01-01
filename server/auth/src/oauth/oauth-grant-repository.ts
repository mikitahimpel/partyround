import { Context, Effect, Layer, Option, Schema } from "effect";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import {
  Database,
  oauthAccessToken,
  oauthClient,
  oauthClientUsage,
  oauthConsent,
  oauthRefreshToken,
} from "@partyround/server-db";

/** A user's consent to an OAuth client, joined with the client's public fields. */
export interface OAuthGrant {
  readonly clientId: string;
  readonly clientName: string | null;
  readonly clientUri: string | null;
  readonly clientIcon: string | null;
  readonly scopes: ReadonlyArray<string>;
  readonly grantedAt: number;
  readonly lastUsedAt: number | null;
}

// The plugin stores scopes as a JSON array; anything else is treated as no scope at all.
const decodeScopes = Schema.decodeUnknownOption(Schema.Array(Schema.String));

const scopesOf = (value: unknown): ReadonlyArray<string> =>
  Option.getOrElse(decodeScopes(value), () => []);

const grantColumns = {
  clientId: oauthConsent.clientId,
  clientName: oauthClient.name,
  clientUri: oauthClient.uri,
  clientIcon: oauthClient.icon,
  scopes: oauthConsent.scopes,
  grantedAt: oauthConsent.createdAt,
  lastUsedAt: oauthClientUsage.lastUsedAt,
};

type GrantRow = {
  readonly clientId: string;
  readonly clientName: string | null;
  readonly clientUri: string | null;
  readonly clientIcon: string | null;
  readonly scopes: unknown;
  readonly grantedAt: Date;
  readonly lastUsedAt: number | null;
};

const toGrant = (row: GrantRow): OAuthGrant => ({
  ...row,
  scopes: scopesOf(row.scopes),
  grantedAt: row.grantedAt.getTime(),
});

const ownedBy = (userId: string, clientId: string) =>
  and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId));

export class OAuthGrantRepository extends Context.Service<OAuthGrantRepository>()(
  "OAuthGrantRepository",
  {
    make: Effect.gen(function* () {
      const database = yield* Database;

      const listForUser = Effect.fn("OAuthGrantRepository.listForUser")(function* (userId: string) {
        const rows = yield* database.use((db) =>
          db
            .select(grantColumns)
            .from(oauthConsent)
            .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
            .leftJoin(
              oauthClientUsage,
              and(
                eq(oauthClientUsage.clientId, oauthConsent.clientId),
                eq(oauthClientUsage.userId, userId),
              ),
            )
            .where(eq(oauthConsent.userId, userId))
            .orderBy(oauthConsent.createdAt),
        );
        return rows.map(toGrant);
      });

      const hasGrant = Effect.fn("OAuthGrantRepository.hasGrant")(function* (
        userId: string,
        clientId: string,
      ) {
        const rows = yield* database.use((db) =>
          db.select({ id: oauthConsent.id }).from(oauthConsent).where(ownedBy(userId, clientId)),
        );
        return rows.length > 0;
      });

      // Only a use more than `staleAfterMs` after the stored one is written, so a busy client
      // costs one write a minute rather than one per request.
      const recordUse = Effect.fn("OAuthGrantRepository.recordUse")(function* (
        userId: string,
        clientId: string,
        now: number,
        staleAfterMs: number,
      ) {
        yield* database.use((db) =>
          db
            .insert(oauthClientUsage)
            .values({ userId, clientId, lastUsedAt: now })
            .onConflictDoUpdate({
              target: [oauthClientUsage.userId, oauthClientUsage.clientId],
              set: { lastUsedAt: sql`excluded.last_used_at` },
              setWhere: lt(oauthClientUsage.lastUsedAt, now - staleAfterMs),
            }),
        );
      });

      // Access tokens are JWTs that stay valid until they expire, so the MCP gate also checks
      // `hasGrant`; revoking the refresh tokens stops the client from getting new ones.
      const revoke = Effect.fn("OAuthGrantRepository.revoke")(function* (
        userId: string,
        clientId: string,
        now: Date,
      ) {
        const deleted = yield* database.use((db) =>
          db
            .delete(oauthConsent)
            .where(ownedBy(userId, clientId))
            .returning({ id: oauthConsent.id }),
        );
        yield* database.use((db) =>
          db
            .update(oauthRefreshToken)
            .set({ revoked: now })
            .where(
              and(
                eq(oauthRefreshToken.userId, userId),
                eq(oauthRefreshToken.clientId, clientId),
                isNull(oauthRefreshToken.revoked),
              ),
            ),
        );
        yield* database.use((db) =>
          db
            .update(oauthAccessToken)
            .set({ revoked: now })
            .where(
              and(
                eq(oauthAccessToken.userId, userId),
                eq(oauthAccessToken.clientId, clientId),
                isNull(oauthAccessToken.revoked),
              ),
            ),
        );
        yield* database.use((db) =>
          db
            .delete(oauthClientUsage)
            .where(
              and(eq(oauthClientUsage.userId, userId), eq(oauthClientUsage.clientId, clientId)),
            ),
        );
        return deleted.length > 0;
      });

      return { listForUser, hasGrant, recordUse, revoke };
    }),
  },
) {
  static readonly layer = Layer.effect(OAuthGrantRepository, OAuthGrantRepository.make);
}
