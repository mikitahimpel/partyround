import { Effect, Function, Layer, Option } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { AtomHttpApi } from "effect/reactivity";
import { PartyRoundApi } from "@partyround/protocol";
import type { SessionConfigShape } from "../socket/session-config";
import { credentialsAtom, sessionConfigAtom, type Credentials } from "./session-config";

const withToken = (credentials: Option.Option<Credentials>) => {
  const token = Option.flatMapNullishOr(credentials, (current) => current.token);
  if (Option.isNone(token)) return Function.identity<HttpClient.HttpClient>;
  return HttpClient.mapRequest(HttpClientRequest.bearerToken(token.value));
};

const httpClientLayer = (config: SessionConfigShape, credentials: Option.Option<Credentials>) =>
  Layer.effect(
    HttpClient.HttpClient,
    HttpClient.HttpClient.pipe(
      Effect.map((client) =>
        client.pipe(
          HttpClient.mapRequest(HttpClientRequest.prependUrl(config.apiUrl)),
          withToken(credentials),
        ),
      ),
    ),
  ).pipe(
    Layer.provide(FetchHttpClient.layer),
    Layer.provide(Layer.succeed(FetchHttpClient.RequestInit, { credentials: "include" })),
  );

export class ApiClient extends AtomHttpApi.Service<ApiClient>()("ApiClient", {
  api: PartyRoundApi,
  httpClient: (get) => httpClientLayer(get(sessionConfigAtom), get(credentialsAtom)),
}) {}
