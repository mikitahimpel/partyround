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

// A request that never answers (a stalled connection) would leave its action running forever.
// Drawing a picture takes up to about 20 seconds.
export const REQUEST_TIMEOUT_MS = 30_000;
// Writing a pack is the slowest call: a full Board set takes the model about 30 seconds, and a
// plan the server rejects is written a second time. Cloudflare drops a request at 100 seconds.
export const PACK_WRITING_TIMEOUT_MS = 90_000;
const PACK_WRITING_PATHS = ["/packs/interview", "/packs/generate"];

const urlOf = (input: RequestInfo | URL) => (input instanceof Request ? input.url : String(input));

/** How long a request may take: pack writing gets longer than every other call. */
export const timeoutFor = (input: RequestInfo | URL) => {
  const path = new URL(urlOf(input), "http://local.invalid").pathname;
  const writesPack = PACK_WRITING_PATHS.some((suffix) => path.endsWith(suffix));
  return writesPack ? PACK_WRITING_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
};

/** `fetch` that gives up after `timeoutMs`, alongside the caller's own abort signal. */
export const fetchWithTimeout =
  (timeoutMs: number, run: typeof fetch = globalThis.fetch): typeof fetch =>
  (input, init) => {
    const deadline = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
    return run(input, { ...init, signal });
  };

const fetchTransport = Layer.mergeAll(
  FetchHttpClient.layer,
  Layer.succeed(FetchHttpClient.RequestInit, { credentials: "include" }),
  Layer.succeed(FetchHttpClient.Fetch, (input, init) =>
    fetchWithTimeout(timeoutFor(input))(input, init),
  ),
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
