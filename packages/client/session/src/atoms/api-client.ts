import { Effect, Function, Layer, Option } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { Atom, AtomHttpApi } from "effect/reactivity";
import { PartyRoundApi } from "@partyround/protocol";
import type { SessionConfigShape } from "../socket/session-config";
import { credentialsAtom, sessionConfigAtom, type Credentials } from "./session-config";

const withToken = (credentials: Option.Option<Credentials>) => {
  const token = Option.flatMapNullishOr(credentials, (current) => current.token);
  if (Option.isNone(token)) return Function.identity<HttpClient.HttpClient>;
  return HttpClient.mapRequest(HttpClientRequest.bearerToken(token.value));
};

const fetchTransport = Layer.merge(
  FetchHttpClient.layer,
  Layer.succeed(FetchHttpClient.RequestInit, { credentials: "include" }),
);

// The transport is an atom so a host or a test can swap the fetch it runs on.
export const httpTransportAtom = Atom.make<Layer.Layer<HttpClient.HttpClient>>(fetchTransport).pipe(
  Atom.keepAlive,
);

// The fetch client reads `FetchHttpClient.Fetch` per request from the calling fiber, which the
// AtomHttpApi layer does not expose; the transport's own services ride along with each request.
const withTransportServices = Effect.gen(function* () {
  const client = yield* HttpClient.HttpClient;
  const services = yield* Effect.context<never>();
  return client.pipe(HttpClient.transformResponse(Effect.provideContext(services)));
});

const httpClientLayer = (
  transport: Layer.Layer<HttpClient.HttpClient>,
  config: SessionConfigShape,
  credentials: Option.Option<Credentials>,
) =>
  Layer.effect(
    HttpClient.HttpClient,
    withTransportServices.pipe(
      Effect.map((client) =>
        client.pipe(
          HttpClient.mapRequest(HttpClientRequest.prependUrl(config.apiUrl)),
          withToken(credentials),
        ),
      ),
    ),
  ).pipe(Layer.provide(transport));

export class ApiClient extends AtomHttpApi.Service<ApiClient>()("ApiClient", {
  api: PartyRoundApi,
  httpClient: (get) =>
    httpClientLayer(get(httpTransportAtom), get(sessionConfigAtom), get(credentialsAtom)),
}) {}
