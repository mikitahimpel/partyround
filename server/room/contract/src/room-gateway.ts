import { Context, Data, type Effect } from "effect";
import type { RoomGatewayError, RoomPackRefusedError } from "./room-errors";
import type { RoomSetupRequest } from "./room-setup-request";

export type Admission = Data.TaggedEnum<{
  Admitted: {};
  RoomFull: {};
  // A game is being played; newcomers wait for the lobby (returning players are let back in).
  GameInProgress: {};
  Closed: {};
}>;
export const Admission = Data.taggedEnum<Admission>();

export type RoomGatewayShape = {
  readonly admission: (code: string) => Effect.Effect<Admission, RoomGatewayError>;
  readonly revokeDisplay: (
    code: string,
    displayId: string,
  ) => Effect.Effect<void, RoomGatewayError>;
  readonly loadPack: (
    code: string,
    request: RoomSetupRequest,
  ) => Effect.Effect<void, RoomGatewayError | RoomPackRefusedError>;
  readonly switchGame: (
    code: string,
    request: RoomSetupRequest,
  ) => Effect.Effect<void, RoomGatewayError | RoomPackRefusedError>;
};

/** The running room, reached from outside it: admission, display revocation and game setup. */
export class RoomGateway extends Context.Service<RoomGateway, RoomGatewayShape>()("RoomGateway") {}
