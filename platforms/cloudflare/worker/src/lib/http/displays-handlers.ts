import { Effect, Option } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { CurrentUser } from "@partyround/protocol-auth";
import {
  DISPLAY_TOKEN_HEADER,
  StepRefused,
  type SteerPayload,
  TvNotHost,
} from "@partyround/protocol-display";
import { type ApiError, Forbidden, Validation } from "@partyround/protocol-http";
import { DisplayService } from "@partyround/server-display";
import { RoomPlanService } from "@partyround/server-library-contract";
import { RoomGateway, RoomService } from "@partyround/server-room-contract";
import { toApiError, type DomainError } from "./api-errors";
import { requireOwnedRoom } from "./room-access";

type SteerFailure = ApiError | TvNotHost | StepRefused;

// The steer endpoint's own refusals pass as they are; every other failure is the API's.
const steerFailure = (error: SteerFailure | DomainError): Effect.Effect<never, SteerFailure> =>
  error._tag === "TvNotHost" || error._tag === "StepRefused"
    ? Effect.fail(error)
    : toApiError(error);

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

    // Refusals keep their reason, so each TV can say it in its own language.
    const steerAnswer = (displayId: string, token: string, payload: SteerPayload) =>
      steer(displayId, token, payload).pipe(
        Effect.catchTags({
          DisplayNotHostError: ({ reason, message }) =>
            Effect.fail(new TvNotHost({ reason, message })),
          RoomStepRefusedError: ({ reason, message }) =>
            Effect.fail(new StepRefused({ reason, message })),
          RoomStepMalformedError: ({ message }) => Effect.fail(new Validation({ message })),
        }),
        Effect.catch(steerFailure),
      );

    return handlers
      .handle("register", () => displays.register().pipe(Effect.catch(toApiError)))
      .handle("pairing", ({ params, headers }) =>
        displays
          .pairing(params.displayId, headers[DISPLAY_TOKEN_HEADER])
          .pipe(Effect.catch(toApiError)),
      )
      .handle("isPairingCode", ({ params }) =>
        displays.isPairingCode(params.code).pipe(
          Effect.map((pairing) => ({ pairing })),
          Effect.catch(toApiError),
        ),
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
      .handle("leaveRoom", ({ params, headers }) =>
        displays
          .leaveRoom(params.displayId, headers[DISPLAY_TOKEN_HEADER])
          .pipe(Effect.catch(toApiError)),
      )
      .handle("steer", ({ params, headers, payload }) =>
        steerAnswer(params.displayId, headers[DISPLAY_TOKEN_HEADER], payload),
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
