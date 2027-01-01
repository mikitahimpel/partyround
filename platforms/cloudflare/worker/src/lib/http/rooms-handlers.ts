import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { CurrentUser } from "@partyround/protocol-auth";
import { AuthService } from "@partyround/server-auth";
import {
  Admission,
  RoomFullError,
  RoomGameInProgressError,
  RoomGateway,
  RoomNotAcceptingPlayersError,
  RoomService,
  SessionService,
} from "@partyround/server-room-contract";
import { toApiError } from "./api-errors";
import {
  ensureJoinableStatus,
  GuestRefusal,
  requireOwnedRoom,
  requireRegisteredUser,
} from "./room-access";

const DEFAULT_GUEST_NAME = "Guest";

const admitOrFail = (code: string) =>
  Admission.$match({
    Admitted: () => Effect.void,
    RoomFull: () => Effect.fail(new RoomFullError({ code })),
    GameInProgress: () => Effect.fail(new RoomGameInProgressError({ code })),
    Closed: () => Effect.fail(new RoomNotAcceptingPlayersError({ code })),
  });

export const RoomsHandlersLive = HttpApiBuilder.group(PartyRoundApi, "rooms", (handlers) =>
  Effect.gen(function* () {
    const rooms = yield* RoomService;
    const sessions = yield* SessionService;
    const gateway = yield* RoomGateway;
    const auth = yield* AuthService;

    return handlers
      .handle("create", ({ payload }) =>
        Effect.gen(function* () {
          const user = yield* requireRegisteredUser(GuestRefusal.createRoom);
          return yield* rooms.create({ ...payload, createdBy: user.id });
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("list", () =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          return yield* rooms.listByUser(user.id);
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("get", ({ params }) => rooms.getByCode(params.code).pipe(Effect.catch(toApiError)))
      .handle("sessions", ({ params }) =>
        rooms.getByCode(params.code).pipe(
          Effect.flatMap((room) => sessions.history(room)),
          Effect.catch(toApiError),
        ),
      )
      .handle("update", ({ params, payload }) =>
        Effect.gen(function* () {
          yield* requireOwnedRoom(rooms, params.code);
          return yield* rooms.update(params.code, payload);
        }).pipe(Effect.catch(toApiError)),
      )
      .handle("join", ({ params, payload }) =>
        Effect.gen(function* () {
          const room = yield* rooms.getByCode(params.code);
          yield* ensureJoinableStatus(room);
          const admission = yield* gateway.admission(params.code);
          yield* admitOrFail(params.code)(admission);
          const guest = yield* auth.createGuestSession(payload.displayName ?? DEFAULT_GUEST_NAME);
          return { room, userId: guest.userId, token: guest.token };
        }).pipe(Effect.catch(toApiError)),
      );
  }),
);
