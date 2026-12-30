import { Effect, Option } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { CurrentUser } from "@partyround/protocol-auth";
import { DISPLAY_TOKEN_HEADER, type SteerPayload } from "@partyround/protocol-display";
import { Forbidden } from "@partyround/protocol-http";
import { DisplayService } from "@partyround/server-display";
import { RoomPlanService } from "@partyround/server-library-contract";
import { RoomGateway, RoomService } from "@partyround/server-room-contract";
import { toApiError } from "./api-errors";
import { requireOwnedRoom } from "./room-access";

// A guest's account ends with the browser it lives in; a TV linked to it would outlive it.
const accountHolder = Effect.gen(function* () {
  const user = yield* CurrentUser;
  if (user.isGuest) {
    return yield* new Forbidden({ message: "Sign in with an account to link a TV" });
  }
  return user;
});

export const DisplaysHandlersLive = HttpApiBuilder.group(PartyRoundApi, "displays", (handlers) =>
  Effect.gen(function* () {
    const displays = yield* DisplayService;
    const rooms = yield* RoomService;
    const gateway = yield* RoomGateway;
    const plans = yield* RoomPlanService;

    // The TV's step, taken for the owner it is linked to; the night moves through the library.
    const steer = Effect.fn("displays.steer")(function* (
      displayId: string,
      token: string,
      payload: SteerPayload,
    ) {
      const hostId = yield* displays.hostOf(displayId, token, payload.roomCode);
      if (payload.step._tag === "Night") {
        const room = yield* rooms.getByCode(payload.roomCode);
        const move = payload.step.move === "Previous" ? plans.previous : plans.next;
        yield* move(hostId, room);
        return;
      }
      yield* gateway.steer(payload.roomCode, hostId, payload.step);
    });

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
      )
      .handle("startLink", ({ params, headers }) =>
        displays
          .startLink(params.displayId, headers[DISPLAY_TOKEN_HEADER])
          .pipe(Effect.catch(toApiError)),
      )
      .handle("signOut", ({ params, headers }) =>
        displays
          .signOut(params.displayId, headers[DISPLAY_TOKEN_HEADER])
          .pipe(Effect.catch(toApiError)),
      )
      .handle("chooseRoom", ({ params, headers, payload }) =>
        displays
          .chooseRoom(params.displayId, headers[DISPLAY_TOKEN_HEADER], payload.roomCode)
          .pipe(Effect.catch(toApiError)),
      )
      .handle("steer", ({ params, headers, payload }) =>
        steer(params.displayId, headers[DISPLAY_TOKEN_HEADER], payload).pipe(
          Effect.catch(toApiError),
        ),
      )
      .handle("confirmLink", ({ payload }) =>
        Effect.gen(function* () {
          const user = yield* accountHolder;
          return yield* displays.confirmLink(user.id, payload.code);
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("linked", () =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          return yield* displays.linked(user.id);
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("unlink", ({ params }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const room = yield* displays.unlink(user.id, params.displayId);
          // The TV may be showing a room right now; close its socket there too.
          if (Option.isSome(room)) yield* gateway.revokeDisplay(room.value, params.displayId);
        }).pipe(Effect.catch(toApiError)),
      );
  }),
);
