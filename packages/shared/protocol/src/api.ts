import { HttpApi, type HttpApiClient } from "effect/http-api";
import { AiApi } from "./ai-api";
import { ConnectedAppsApi } from "./connected-apps-api";
import { DiagnosticsApi } from "./diagnostics-api";
import { DisplaysApi } from "./displays-api";
import { LibraryApi } from "./library-api";
import { RoomsApi } from "./rooms-api";
import { SessionApi } from "./session-api";

export const PartyRoundApi = HttpApi.make("partyround")
  .add(SessionApi, RoomsApi, DisplaysApi, AiApi, LibraryApi, DiagnosticsApi, ConnectedAppsApi)
  .annotate(HttpApi.HeadersParseOptions, {});

export type PartyRoundClient = HttpApiClient.ForApi<typeof PartyRoundApi>;
