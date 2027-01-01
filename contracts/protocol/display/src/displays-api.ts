import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import {
  DisplayId,
  DisplayPairing,
  DisplayRegistration,
  LinkCode,
  LinkedDisplay,
  PairedDisplay,
  PairingCodeInput,
} from "./display-pairing";
import { ApiErrors, STRICT_PARSE_OPTIONS, strictPayload } from "@partyround/protocol-http";
import { RoomCodeParams } from "@partyround/protocol-room";
import { Authentication } from "@partyround/protocol-auth";
import { HostStep, RejectionReason } from "@partyround/game-sdk";

export const DISPLAY_TOKEN_HEADER = "x-display-token";

export const PairDisplayPayload = Schema.Struct({ pairingCode: PairingCodeInput });
export type PairDisplayPayload = typeof PairDisplayPayload.Type;

export const ConfirmLinkPayload = Schema.Struct({ code: PairingCodeInput });
export type ConfirmLinkPayload = typeof ConfirmLinkPayload.Type;

export const ChooseRoomPayload = Schema.Struct({ roomCode: RoomCodeParams.code });
export type ChooseRoomPayload = typeof ChooseRoomPayload.Type;

/** A host step from a TV; the room checks its game action with the game's codec. */
export const SteerPayload = Schema.Struct({
  roomCode: RoomCodeParams.code,
  step: HostStep,
});
export type SteerPayload = typeof SteerPayload.Type;

/** Why a TV may not steer a room. Each screen says it in its own language. */
export const TvNotHostReason = Schema.Literals([
  "UnknownDisplay",
  "NotLinked",
  "OtherRoom",
  "NotOwner",
]);
export type TvNotHostReason = typeof TvNotHostReason.Type;

export class TvNotHost extends Schema.TaggedError<TvNotHost>()(
  "TvNotHost",
  { reason: TvNotHostReason, message: Schema.String },
  { httpApiStatus: 403 },
) {}

/** The room turned the step down, for a reason the TV explains in its own language. */
export class StepRefused extends Schema.TaggedError<StepRefused>()(
  "StepRefused",
  { reason: RejectionReason, message: Schema.String },
  { httpApiStatus: 409 },
) {}

const displayParams = { displayId: DisplayId };
const displayToken = { [DISPLAY_TOKEN_HEADER]: Schema.String };

/** Whether a typed code is a TV's pairing code, so a join page can say so. */
export const PairingCodeCheck = Schema.Struct({ pairing: Schema.Boolean });
export type PairingCodeCheck = typeof PairingCodeCheck.Type;

export const DisplaysApi = HttpApiGroup.make("displays").add(
  HttpApiEndpoint.post("register", "/displays", {
    success: DisplayRegistration,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("pairing", "/displays/:displayId", {
    params: displayParams,
    headers: displayToken,
    success: DisplayPairing,
    error: ApiErrors,
  }),
  // Open to guests: a guest who typed the TV's code on the join page is told it is the TV's,
  // not the room's. It answers yes or no only; pairing still needs the host's account.
  HttpApiEndpoint.get("isPairingCode", "/display-codes/:code", {
    params: RoomCodeParams,
    success: PairingCodeCheck,
    error: ApiErrors,
  }),
  HttpApiEndpoint.post("pair", "/rooms/:code/displays", {
    params: RoomCodeParams,
    payload: PairDisplayPayload,
    success: PairedDisplay,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("list", "/rooms/:code/displays", {
    params: RoomCodeParams,
    success: Schema.Array(PairedDisplay),
    error: ApiErrors,
  }).middleware(Authentication),
  HttpApiEndpoint.delete("revoke", "/rooms/:code/displays/:displayId", {
    params: { ...RoomCodeParams, ...displayParams },
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // Linking a TV to an account, like a device sign-in: the TV asks for a code with its own
  // token, a signed-in host confirms it on the web, and the TV's token then speaks for the TV
  // on that host's behalf, for the host's rooms only.
  HttpApiEndpoint.post("startLink", "/displays/:displayId/link", {
    params: displayParams,
    headers: displayToken,
    success: LinkCode,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.delete("signOut", "/displays/:displayId/link", {
    params: displayParams,
    headers: displayToken,
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.put("chooseRoom", "/displays/:displayId/room", {
    params: displayParams,
    headers: displayToken,
    payload: ChooseRoomPayload,
    success: DisplayPairing,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // A linked TV steps back from the room it shows to its host's list of rooms.
  HttpApiEndpoint.delete("leaveRoom", "/displays/:displayId/room", {
    params: displayParams,
    headers: displayToken,
    success: DisplayPairing,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // A TV linked to the room owner's account steers the room as its host. Any other TV, a guest
  // TV paired with a code included, is refused with 403.
  HttpApiEndpoint.post("steer", "/displays/:displayId/host", {
    params: displayParams,
    headers: displayToken,
    payload: SteerPayload,
    success: HttpApiSchema.NoContent,
    error: [...ApiErrors, TvNotHost, StepRefused],
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("confirmLink", "/display-links", {
    payload: ConfirmLinkPayload,
    success: LinkedDisplay,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("linked", "/display-links", {
    success: Schema.Array(LinkedDisplay),
    error: ApiErrors,
  }).middleware(Authentication),
  HttpApiEndpoint.delete("unlink", "/display-links/:displayId", {
    params: displayParams,
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
);
