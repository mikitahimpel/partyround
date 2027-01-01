import { Context, Data, type Effect } from "effect";
import type { HostStep, RoomPhase } from "@partyround/game-sdk";
import type {
  RoomGatewayError,
  RoomPackRefusedError,
  RoomStepMalformedError,
  RoomStepRefusedError,
} from "./room-errors";
import type { EndSessionRequest, RoomSetupRequest } from "./room-setup-request";

/** Who is at the table (online players, the host among them) and what its game is doing. */
export type Lineup = {
  readonly players: number;
  readonly phase: RoomPhase;
};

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
  readonly lineup: (code: string) => Effect.Effect<Lineup, RoomGatewayError>;
  readonly revokeDisplay: (
    code: string,
    displayId: string,
  ) => Effect.Effect<void, RoomGatewayError>;
  readonly loadPack: (
    code: string,
    request: RoomSetupRequest,
  ) => Effect.Effect<void, RoomGatewayError | RoomPackRefusedError>;
  /** Starts the room's next game with the table seated; a game night's move shelves the last. */
  readonly startSession: (
    code: string,
    request: RoomSetupRequest,
  ) => Effect.Effect<void, RoomGatewayError | RoomPackRefusedError>;
  /** Tells the room's clients that it changed outside the room (its queue), to reload it. */
  readonly announceChange: (code: string) => Effect.Effect<void, RoomGatewayError>;
  /** Ends the game on the table; the players wait in its lobby for the next one. */
  readonly endSession: (
    code: string,
    request: EndSessionRequest,
  ) => Effect.Effect<void, RoomGatewayError>;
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
