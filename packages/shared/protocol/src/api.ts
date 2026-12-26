import { HttpApi, type HttpApiClient } from "effect/http-api";
import { AiApi } from "./ai-api";
import { DiagnosticsApi } from "./diagnostics-api";
import { GamesApi } from "./games-api";
import { RoomsApi } from "./rooms-api";
import { SessionApi } from "./session-api";

export const PartyRoundApi = HttpApi.make("partyround")
  .add(SessionApi, RoomsApi, GamesApi, AiApi, DiagnosticsApi)
  .annotate(HttpApi.HeadersParseOptions, {});

export type PartyRoundClient = HttpApiClient.ForApi<typeof PartyRoundApi>;
