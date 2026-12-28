import { HttpApi, type HttpApiClient } from "effect/http-api";
import { ConnectedAppsApi, DiagnosticsApi, SessionApi } from "@partyround/protocol-auth";
import { DisplaysApi } from "@partyround/protocol-display";
import { ImagesApi } from "@partyround/protocol-images";
import { LibraryApi } from "@partyround/protocol-library";
import { AiApi, RoomsApi } from "@partyround/protocol-room";

export const PartyRoundApi = HttpApi.make("partyround")
  .add(
    SessionApi,
    RoomsApi,
    DisplaysApi,
    AiApi,
    LibraryApi,
    ImagesApi,
    DiagnosticsApi,
    ConnectedAppsApi,
  )
  .annotate(HttpApi.HeadersParseOptions, {});

export type PartyRoundClient = HttpApiClient.ForApi<typeof PartyRoundApi>;
