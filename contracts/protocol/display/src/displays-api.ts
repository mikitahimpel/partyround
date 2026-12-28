import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import {
  DisplayId,
  DisplayPairing,
  DisplayRegistration,
  PairedDisplay,
  PairingCodeInput,
} from "./display-pairing";
import { ApiErrors, STRICT_PARSE_OPTIONS, strictPayload } from "@partyround/protocol-http";
import { RoomCodeParams } from "@partyround/protocol-room";
import { Authentication } from "@partyround/protocol-auth";

export const DISPLAY_TOKEN_HEADER = "x-display-token";

export const PairDisplayPayload = Schema.Struct({ pairingCode: PairingCodeInput });
export type PairDisplayPayload = typeof PairDisplayPayload.Type;

const displayParams = { displayId: DisplayId };

export const DisplaysApi = HttpApiGroup.make("displays").add(
  HttpApiEndpoint.post("register", "/displays", {
    success: DisplayRegistration,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("pairing", "/displays/:displayId", {
    params: displayParams,
    headers: { [DISPLAY_TOKEN_HEADER]: Schema.String },
    success: DisplayPairing,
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
);
