import { Context, Data, type Effect } from "effect";
import type { HostStep } from "@partyround/game-sdk";
import type {
  RoomGatewayError,
  RoomPackRefusedError,
  RoomStepMalformedError,
  RoomStepRefusedError,
} from "./room-errors";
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
  /** A room or game step taken as the room's host, `hostId`, from a TV linked to them. */
  readonly steer: (
    code: string,
    hostId: string,
    step: HostStep<unknown>,
  ) => Effect.Effect<void, RoomGatewayError | RoomStepRefusedError | RoomStepMalformedError>;
};

/**
 * The running room, reached from outside it: admission, display revocation, game setup and the
 * host's steps from a TV.
 */
export class RoomGateway extends Context.Service<RoomGateway, RoomGatewayShape>()("RoomGateway") {}
