import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { CurrentUser } from "@partyround/protocol-auth";
import { ConnectedAppsService } from "@partyround/server-auth";
import { toApiError } from "./api-errors";

export const ConnectedAppsHandlersLive = HttpApiBuilder.group(
  PartyRoundApi,
  "connectedApps",
  (handlers) =>
    Effect.gen(function* () {
      const apps = yield* ConnectedAppsService;

      return handlers
        .handle("list", () =>
          Effect.gen(function* () {
            const user = yield* CurrentUser;
            return yield* apps.list(user.id);
          }).pipe(Effect.catch(toApiError)),
        )
        .handle("revoke", ({ params }) =>
          Effect.gen(function* () {
            const user = yield* CurrentUser;
            yield* apps.revoke(user.id, params.clientId);
          }).pipe(Effect.catch(toApiError)),
        );
    }),
);
