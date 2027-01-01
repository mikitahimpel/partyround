import { Clock, Context, Effect, Layer } from "effect";
import type { ConnectedApp } from "@partyround/protocol-auth";
import { ConnectedAppNotFoundError } from "./oauth-errors";
import { type OAuthGrant, OAuthGrantRepository } from "./oauth-grant-repository";

// A client that registered without a name still needs a label in "Connected apps".
const UNNAMED_CLIENT = "Unnamed app";

// "Last used" is read in minutes and days, so a client busy with a game night needs one write a
// minute, not one per MCP request.
const LAST_USED_PRECISION_MS = 60 * 1000;

const toConnectedApp = (grant: OAuthGrant): ConnectedApp => ({
  clientId: grant.clientId,
  name: grant.clientName ?? UNNAMED_CLIENT,
  uri: grant.clientUri,
  icon: grant.clientIcon,
  scopes: grant.scopes,
  connectedAt: grant.grantedAt,
  lastUsedAt: grant.lastUsedAt,
});

export class ConnectedAppsService extends Context.Service<ConnectedAppsService>()(
  "ConnectedAppsService",
  {
    make: Effect.gen(function* () {
      const grants = yield* OAuthGrantRepository;

      const list = Effect.fn("ConnectedAppsService.list")(function* (userId: string) {
        const found = yield* grants.listForUser(userId);
        return found.map(toConnectedApp);
      });

      const revoke = Effect.fn("ConnectedAppsService.revoke")(function* (
        userId: string,
        clientId: string,
      ) {
        const now = new Date(yield* Clock.currentTimeMillis);
        const revoked = yield* grants.revoke(userId, clientId, now);
        if (!revoked) return yield* new ConnectedAppNotFoundError({ clientId });
      });

      const isConnected = Effect.fn("ConnectedAppsService.isConnected")(function* (
        userId: string,
        clientId: string,
      ) {
        return yield* grants.hasGrant(userId, clientId);
      });

      const recordUse = Effect.fn("ConnectedAppsService.recordUse")(function* (
        userId: string,
        clientId: string,
      ) {
        const now = yield* Clock.currentTimeMillis;
        yield* grants.recordUse(userId, clientId, now, LAST_USED_PRECISION_MS);
      });

      return { list, revoke, isConnected, recordUse };
    }),
  },
) {
  static readonly layer = Layer.effect(ConnectedAppsService, ConnectedAppsService.make);
}
