import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";
import { DisplayService } from "@partyround/server-display";
import { RoomGateway, RoomService } from "@partyround/server-room-contract";
import { toApiError } from "./api-errors";
import { requireOwnedRoom } from "./room-access";

export const DisplaysHandlersLive = HttpApiBuilder.group(PartyRoundApi, "displays", (handlers) =>
  Effect.gen(function* () {
    const displays = yield* DisplayService;
    const rooms = yield* RoomService;
    const gateway = yield* RoomGateway;

    return handlers
      .handle("register", () => displays.register().pipe(Effect.catch(toApiError)))
      .handle("pairing", ({ params, headers }) =>
        displays
          .pairing(params.displayId, headers[DISPLAY_TOKEN_HEADER])
          .pipe(Effect.catch(toApiError)),
      )
      .handle("pair", ({ params, payload }) =>
        Effect.gen(function* () {
          yield* requireOwnedRoom(rooms, params.code);
          return yield* displays.pair(params.code, payload.pairingCode);
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("list", ({ params }) =>
        Effect.gen(function* () {
          yield* requireOwnedRoom(rooms, params.code);
          return yield* displays.list(params.code);
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("revoke", ({ params }) =>
        Effect.gen(function* () {
          yield* requireOwnedRoom(rooms, params.code);
          yield* displays.revoke(params.code, params.displayId);
          yield* gateway.revokeDisplay(params.code, params.displayId);
        }).pipe(Effect.catch(toApiError)),
      );
  }),
);
